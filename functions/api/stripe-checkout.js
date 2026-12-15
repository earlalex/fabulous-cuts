// functions/api/stripe-checkout.js
import { verifyFirebaseJwt, verifyAdminRequest } from '../../utils/backend-auth.js';
import { getFirestoreAdminHeaders } from '../../utils/firebase-admin-edge.js';

const STRIPE_PRICE_ID_REGEX = /^price_[a-zA-Z0-9]{6,128}$/;
const SAFE_DOC_ID_REGEX = /^[a-zA-Z0-9._-]{1,128}$/;

function clampQuantity(rawQty) {
  const n = parseInt(rawQty, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, 100);
}

function sanitizeSameOriginRedirect(rawUrl, origin, fallbackUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return fallbackUrl;
  try {
    const parsed = new URL(rawUrl, origin);
    if (parsed.origin !== origin) return fallbackUrl;
    return parsed.href;
  } catch {
    return fallbackUrl;
  }
}

/**
 * Resolves authoritative product pricing from Firestore `content/{itemId}` on the server.
 * Prevents client-side price tampering when a Stripe priceId is not supplied.
 */
async function lookupAuthoritativeProduct(env, itemId) {
  if (!itemId || !SAFE_DOC_ID_REGEX.test(itemId)) return null;
  if (!env?.FIREBASE_PROJECT_ID || !env?.FIREBASE_API_KEY) return null;

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/content/${encodeURIComponent(itemId)}?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`;
    const headers = await getFirestoreAdminHeaders(env);
    const res = await fetch(url, Object.keys(headers).length ? { headers } : undefined);
    if (!res.ok) return null;
    const doc = await res.json();
    const fields = doc.fields || {};
    const title = fields.title?.stringValue || itemId;
    const stripeFields = fields.stripe?.mapValue?.fields || {};
    const pricingFields = fields.pricing?.mapValue?.fields || {};
    const stripePriceId = stripeFields.priceId?.stringValue || '';
    const paymentType = pricingFields.paymentType?.stringValue || 'full_upfront';
    const basePrice = Number(pricingFields.basePrice?.integerValue ?? pricingFields.basePrice?.doubleValue ?? 0);
    const retainerAmount = Number(pricingFields.retainerAmount?.integerValue ?? pricingFields.retainerAmount?.doubleValue ?? 0);
    const currency = (pricingFields.currency?.stringValue || 'USD').toLowerCase();

    const authoritativeCents = paymentType === 'retainer_invoice' && retainerAmount > 0 ? retainerAmount : basePrice;
    return {
      title,
      stripePriceId: STRIPE_PRICE_ID_REGEX.test(stripePriceId) ? stripePriceId : '',
      amountCents: Number.isFinite(authoritativeCents) && authoritativeCents >= 50 ? Math.round(authoritativeCents) : 0,
      currency
    };
  } catch {
    return null;
  }
}

// Simple Edge-friendly In-Memory Rate Limiter to defend against Denial-of-Wallet attacks
const ipCache = new Map();
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_LIMIT = 20; // 20 requests per minute

function checkRateLimit(ip) {
  const now = Date.now();
  if (!ipCache.has(ip)) {
    ipCache.set(ip, []);
  }
  const timestamps = ipCache.get(ip);
  const validTimestamps = timestamps.filter(t => now - t < WINDOW_MS);
  if (validTimestamps.length >= MAX_LIMIT) {
    return false;
  }
  validTimestamps.push(now);
  ipCache.set(ip, validTimestamps);
  return true;
}

export async function onRequestPost(context) {
  const ip = context.request.headers.get("CF-Connecting-IP") || "127.0.0.1";
  if (!checkRateLimit(ip)) {
    return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a minute." }), {
      status: 429,
      headers: { "Content-Type": "application/json" }
    });
  }

  const { request, env } = context;
  // Unified Environment Variable Law: strictly read STRIPE_SECRET_KEY
  const stripeSecretKey = env.STRIPE_SECRET_KEY;

  if (!stripeSecretKey) {
    console.error('[Stripe Checkout]: Stripe API key not configured');
    return new Response(JSON.stringify({ error: 'Stripe Secret Key is not configured. Please enter your Stripe API key in Admin Settings.' }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const body = await request.json();
    const {
      email,
      userEmail,
      userId,
      userUid,
      role,
      action,
      productId,
      amount,
      currency,
      enableAch,
      priceId,
      mode,
      affiliateId,
      successUrl,
      cancelUrl
    } = body;

    const domain = new URL(request.url).origin;

    if (action === 'verify' && (body.sessionId || body.sessionId === '')) {
      const targetSessionId = body.sessionId;
      if (!targetSessionId) {
        return new Response(JSON.stringify({ paid: false, error: 'Session ID is required' }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }

      try {
        const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${targetSessionId}?expand[]=line_items&expand[]=line_items.data.price.product`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${stripeSecretKey}`
          }
        });

        if (res.ok) {
          const sessionData = await res.json();
          const isPaid = sessionData.payment_status === 'paid';
          const sessionCustomerEmail = (sessionData.customer_details?.email || sessionData.customer_email || '').toLowerCase().trim();

          const requestingUserEmail = (userEmail || email || '').toLowerCase().trim();
          if (!requestingUserEmail) {
            return new Response(JSON.stringify({ paid: false, error: 'Authentication required: Caller email parameter is required to verify session' }), {
              status: 400,
              headers: { "Content-Type": "application/json" }
            });
          }

          if (!sessionCustomerEmail || requestingUserEmail !== sessionCustomerEmail) {
            return new Response(JSON.stringify({ paid: false, error: 'Unauthorized: Session customer email does not match caller or is unbound' }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }

          let lineItems = [];
          if (sessionData.line_items?.data && Array.isArray(sessionData.line_items.data)) {
            lineItems = sessionData.line_items.data.map(li => {
              const productMeta = typeof li.price?.product === 'object' ? li.price.product?.metadata : null;
              const appItemId = productMeta?.appItemId;
              return {
                id: appItemId || (typeof li.price?.product === 'string' ? li.price.product : li.price?.product?.id) || li.id,
                name: li.description || 'Purchased Item',
                type: 'product',
                price: (li.amount_total || 0) / 100 / (li.quantity || 1)
              };
            });
          }

          return new Response(JSON.stringify({
            paid: isPaid,
            customerEmail: sessionCustomerEmail,
            lineItems
          }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }

        const errData = await res.json().catch(() => ({}));
        return new Response(JSON.stringify({ paid: false, error: errData.error?.message || 'Invalid or unconfirmed session' }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      } catch (verifyErr) {
        console.error('[Stripe Checkout]: Session verification exception:', verifyErr);
        return new Response(JSON.stringify({ paid: false, error: 'Session verification failed' }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (action === 'portal') {
      // Security Gate: Customer Billing Portal requires verified Firebase JWT matching the customer email (or Admin auth)
      const authHeader = request.headers.get('Authorization') || '';
      const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();
      const adminAuth = await verifyAdminRequest(request, env, { allowEditor: false, allowDevLocalhost: true });
      let verifiedUserEmail = '';

      if (!adminAuth.authorized) {
        if (!bearerToken || !env.FIREBASE_PROJECT_ID) {
          return new Response(JSON.stringify({ error: 'Authentication required to open Customer Billing Portal.' }), {
            status: 401,
            headers: { "Content-Type": "application/json" }
          });
        }
        const jwt = await verifyFirebaseJwt(bearerToken, env.FIREBASE_PROJECT_ID);
        if (!jwt.valid || !jwt.email) {
          return new Response(JSON.stringify({ error: 'Invalid or expired authentication token.' }), {
            status: 401,
            headers: { "Content-Type": "application/json" }
          });
        }
        verifiedUserEmail = jwt.email.toLowerCase().trim();
      }

      // Create Customer Portal Link (resolve verified email -> Stripe Customer ID)
      try {
        let customerId = adminAuth.authorized ? (body.customerId || '') : '';
        const targetEmail = adminAuth.authorized ? (userEmail || email) : verifiedUserEmail;
        if (!customerId && targetEmail) {
          if (targetEmail.startsWith('cus_')) {
            customerId = targetEmail;
          } else {
            const lookupRes = await fetch(`https://api.stripe.com/v1/customers?email=${encodeURIComponent(targetEmail)}&limit=1`, {
              headers: { 'Authorization': `Bearer ${stripeSecretKey}` }
            });
            if (lookupRes.ok) {
              const lookupData = await lookupRes.json();
              customerId = lookupData.data?.[0]?.id || '';
            }
          }
        }
        if (!customerId) {
          return new Response(JSON.stringify({ error: 'No Stripe customer found for this account.' }), {
            status: 404,
            headers: { "Content-Type": "application/json" }
          });
        }

        const params = new URLSearchParams();
        params.append('customer', customerId);
        params.append('return_url', `${domain}/account`);

        const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${stripeSecretKey}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: params
        });
        
        if (!res.ok) {
          const errorData = await res.json();
          console.error('[Stripe Checkout]: Portal session creation failed:', errorData);
          return new Response(JSON.stringify({ error: errorData.error?.message || 'Failed to create portal session' }), {
            status: res.status,
            headers: { "Content-Type": "application/json" }
          });
        }
        
        const session = await res.json();
        return new Response(JSON.stringify({ url: session.url }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } catch (portalErr) {
        console.error('[Stripe Checkout]: Portal request error:', portalErr);
        return new Response(JSON.stringify({ error: 'Portal request failed' }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    // Determine Mode & Line Items for Checkout Session
    const params = new URLSearchParams();
    const finalMode = mode || (enableAch || productId ? 'payment' : 'subscription');
    params.append('mode', finalMode);

    const targetEmail = userEmail || email;
    if (targetEmail) {
      params.append('customer_email', targetEmail);
    }

    // Process lineItems array with STRICT server-side price verification (blocks client-side amount tampering)
    const callerAdminAuth = await verifyAdminRequest(request, env, { allowEditor: false, allowDevLocalhost: true });
    const allowAdHocAmount = callerAdminAuth.authorized;

    if (body.lineItems && Array.isArray(body.lineItems) && body.lineItems.length > 0) {
      if (body.lineItems.length > 50) {
        return new Response(JSON.stringify({ error: 'Too many line items in checkout request.' }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      for (let index = 0; index < body.lineItems.length; index++) {
        const item = body.lineItems[index] || {};
        const qty = clampQuantity(item.quantity);
        if (item.priceId && STRIPE_PRICE_ID_REGEX.test(String(item.priceId).trim())) {
          params.append(`line_items[${index}][price]`, String(item.priceId).trim());
          params.append(`line_items[${index}][quantity]`, String(qty));
          continue;
        }

        const itemId = String(item.id || item.productId || '').trim();
        const authoritative = await lookupAuthoritativeProduct(env, itemId);
        if (authoritative?.stripePriceId) {
          params.append(`line_items[${index}][price]`, authoritative.stripePriceId);
          params.append(`line_items[${index}][quantity]`, String(qty));
        } else if (authoritative && authoritative.amountCents >= 50) {
          params.append(`line_items[${index}][price_data][unit_amount]`, String(authoritative.amountCents));
          params.append(`line_items[${index}][price_data][currency]`, authoritative.currency);
          params.append(`line_items[${index}][price_data][product_data][name]`, authoritative.title);
          if (itemId) {
            params.append(`line_items[${index}][price_data][product_data][metadata][appItemId]`, itemId);
          }
          params.append(`line_items[${index}][quantity]`, String(qty));
        } else if (allowAdHocAmount && Number(item.amount) >= 50) {
          params.append(`line_items[${index}][price_data][unit_amount]`, String(Math.round(Number(item.amount))));
          params.append(`line_items[${index}][price_data][currency]`, (item.currency || 'USD').toLowerCase());
          params.append(`line_items[${index}][price_data][product_data][name]`, String(item.name || 'Admin Custom Item').slice(0, 120));
          if (itemId) {
            params.append(`line_items[${index}][price_data][product_data][metadata][appItemId]`, itemId);
          }
          params.append(`line_items[${index}][quantity]`, String(qty));
        } else {
          return new Response(JSON.stringify({
            error: 'Unverified product price: checkout requires a valid Stripe priceId or verified Firestore catalog item.'
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
    } else if (priceId) {
      if (!STRIPE_PRICE_ID_REGEX.test(String(priceId).trim())) {
        return new Response(JSON.stringify({ error: 'Invalid Stripe priceId format.' }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      params.append('line_items[0][price]', String(priceId).trim());
      params.append('line_items[0][quantity]', '1');
    } else if (amount !== undefined || productId) {
      const authoritative = await lookupAuthoritativeProduct(env, String(productId || '').trim());
      if (authoritative?.stripePriceId) {
        params.append('line_items[0][price]', authoritative.stripePriceId);
        params.append('line_items[0][quantity]', '1');
      } else if (authoritative && authoritative.amountCents >= 50) {
        params.append('line_items[0][price_data][unit_amount]', String(authoritative.amountCents));
        params.append('line_items[0][price_data][currency]', authoritative.currency);
        params.append('line_items[0][price_data][product_data][name]', authoritative.title);
        params.append('line_items[0][quantity]', '1');
      } else if (allowAdHocAmount && Number(amount) >= 50) {
        params.append('line_items[0][price_data][unit_amount]', String(Math.round(Number(amount))));
        params.append('line_items[0][price_data][currency]', (currency || 'USD').toLowerCase());
        params.append('line_items[0][price_data][product_data][name]', String(productId || 'Admin Custom Purchase').slice(0, 120));
        params.append('line_items[0][quantity]', '1');
      } else {
        return new Response(JSON.stringify({
          error: 'Client-supplied amounts are prohibited. Supply a valid Stripe priceId or catalog productId.'
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
    } else {
      // Default: Create Checkout Session for membership price
      const fallbackPriceId = env.STRIPE_PRICE_ID || env.STRIPE_MEMBERSHIP_PRICE_ID || 'price_1234567890';
      params.append('line_items[0][price]', fallbackPriceId);
      params.append('line_items[0][quantity]', '1');
    }

    const finalSuccessUrl = sanitizeSameOriginRedirect(
      successUrl,
      domain,
      `${domain}/account?session_id={CHECKOUT_SESSION_ID}&payment=success`
    );
    const finalCancelUrl = sanitizeSameOriginRedirect(
      cancelUrl,
      domain,
      `${domain}/account?payment=cancelled`
    );
    params.append('success_url', finalSuccessUrl);
    params.append('cancel_url', finalCancelUrl);


    // Add Metadata
    const uid = userId || userUid || '';
    if (uid) {
      params.append('metadata[userUid]', uid);
    }
    // Security: Sanitize role to prevent privilege escalation to admin/editor via checkout
    let requestedRole = String(role || 'member').toLowerCase();
    if (['admin', 'editor'].includes(requestedRole)) {
      requestedRole = 'member';
    }
    params.append('metadata[role]', requestedRole);
    if (productId) {
      params.append('metadata[productId]', productId);
    }
    if (enableAch) {
      params.append('metadata[enableAch]', 'true');
    }
    if (affiliateId) {
      params.append('metadata[affiliateId]', affiliateId);
    }
    if (body.metadata && typeof body.metadata === 'object') {
      for (const [mKey, mVal] of Object.entries(body.metadata)) {
        if (mKey === 'role' && ['admin', 'editor'].includes(String(mVal).toLowerCase())) {
          continue; // Block privilege escalation attempts via custom metadata object
        }
        params.append(`metadata[${mKey}]`, String(mVal));
      }
    }

    // Handle ACH Direct Debit Payment option
    if (enableAch) {
      params.append('payment_method_types[0]', 'us_bank_account');

      // Only attach Stripe Connect application fee & destination when STRIPE_CONNECTED_ACCOUNT_ID is configured
      if (finalMode === 'payment' && env.STRIPE_CONNECTED_ACCOUNT_ID) {
        params.append('payment_intent_data[application_fee_amount]', '500'); // $5.00 platform fee in cents
        params.append('payment_intent_data[transfer_data][destination]', env.STRIPE_CONNECTED_ACCOUNT_ID);
      }
    } else {
      // Fallback to card if ACH is not requested/enabled
      params.append('payment_method_types[0]', 'card');
    }

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${stripeSecretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params
    });

    if (!res.ok) {
      const errorData = await res.json();
      console.error('[Stripe Checkout]: Session creation failed:', errorData);
      return new Response(JSON.stringify({ error: errorData.error?.message || 'Failed to create checkout session' }), {
        status: res.status,
        headers: { "Content-Type": "application/json" }
      });
    }

    const session = await res.json();

    if (session.error) {
      console.error('[Stripe Checkout Error]:', session.error);
      return new Response(JSON.stringify({ error: session.error.message }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    console.error('[Stripe Endpoint Exception]:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
