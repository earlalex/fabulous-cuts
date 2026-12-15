// functions/api/stripe-webhook.js
import { getFirestoreAdminHeaders } from '../../utils/firebase-admin-edge.js';

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyStripeSignature(rawBody, signatureHeader, secret, toleranceSeconds = 300) {
  if (!signatureHeader || !secret || typeof rawBody !== 'string') return false;

  let timestamp = '';
  const v1Signatures = [];
  for (const part of signatureHeader.split(',')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key === 't' && val) timestamp = val;
    if (key === 'v1' && val) v1Signatures.push(val);
  }

  if (!timestamp || v1Signatures.length === 0) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (toleranceSeconds > 0 && Math.abs(nowSec - tsNum) > toleranceSeconds) {
    return false;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const payload = encoder.encode(`${timestamp}.${rawBody}`);
  const signatureBytes = await crypto.subtle.sign('HMAC', key, payload);
  const actualSig = Array.from(new Uint8Array(signatureBytes))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return v1Signatures.some((candidate) => constantTimeEqual(actualSig, candidate));
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const signature = request.headers.get('stripe-signature');
  // Unified Environment Variable Law: strictly read STRIPE_WEBHOOK_SECRET and STRIPE_SECRET_KEY
  const webhookSecret = env?.STRIPE_WEBHOOK_SECRET;
  const stripeSecretKey = env?.STRIPE_SECRET_KEY;

  if (!stripeSecretKey) {
    console.error('[Stripe Webhook]: Stripe API key not configured');
    return new Response(
      JSON.stringify({ error: 'STRIPE_SECRET_KEY binding missing' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Fail-closed cryptographic verification: STRIPE_WEBHOOK_SECRET and stripe-signature header are mandatory
  if (!webhookSecret) {
    console.error('[Stripe Webhook]: STRIPE_WEBHOOK_SECRET binding missing — rejecting unverified webhook');
    return new Response(
      JSON.stringify({ error: 'STRIPE_WEBHOOK_SECRET binding missing' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!signature) {
    return new Response(
      JSON.stringify({ error: 'Missing stripe-signature header' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const rawBody = await request.text();

    const isValid = await verifyStripeSignature(rawBody, signature, webhookSecret);
    if (!isValid) {
      console.error('[Stripe Webhook]: Signature verification failed');
      return new Response(
        JSON.stringify({ error: 'Webhook signature verification failed' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const event = JSON.parse(rawBody); // Standard JSON event payload

    // Unified Environment Variable Law: strictly read FIREBASE_PROJECT_ID and FIREBASE_API_KEY
    const firebaseProjectId = env.FIREBASE_PROJECT_ID;
    const firestoreApiKey = env.FIREBASE_API_KEY;

    if (!firebaseProjectId || !firestoreApiKey) {
      console.error('[Stripe Webhook]: Firebase configuration missing');
    }

    // Helper to update user document directly via Firestore REST API at the Edge (with updateMask merge)
    async function updateFirestoreUser(userEmail, patchPayload) {
      if (!firebaseProjectId || !userEmail) return;
      const docId = userEmail.replace(/[@.]/g, '_');
      const fields = {};
      const maskParams = [];
      for (const [key, value] of Object.entries(patchPayload)) {
        fields[key] = { stringValue: String(value) };
        maskParams.push(`updateMask.fieldPaths=${encodeURIComponent(key)}`);
      }
      const keyParam = firestoreApiKey ? `key=${encodeURIComponent(firestoreApiKey)}&` : '';
      const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}/databases/(default)/documents/users/${encodeURIComponent(docId)}?${keyParam}${maskParams.join('&')}`;

      try {
        const fsHeaders = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
        await fetch(firestoreUrl, {
          method: 'PATCH',
          headers: fsHeaders,
          body: JSON.stringify({ fields })
        });
      } catch (firestoreErr) {
        console.error('[Stripe Webhook]: Firestore update failed for user:', userEmail, firestoreErr);
      }
    }

    // Helper to log payment receipt to Google Drive: [Site Name] / Reports / YYYY / MM /
    async function logReceiptToDrive(session) {
      const googleToken = env.GOOGLE_SERVICE_ACCOUNT_TOKEN || env.GOOGLE_ACCESS_TOKEN;
      if (!googleToken) return;
      try {
        const { uploadReportToDrive } = await import('../../utils/backend-google-serverless.js');
        const siteName = env.SITE_NAME || 'Foundation Framework';
        const customerEmail = session.customer_email || session.customer_details?.email || 'unknown';
        const fileName = `Receipt_${session.id || Date.now()}.html`;
        const amountPaid = ((session.amount_total || 2900) / 100).toFixed(2);

        const htmlContent = `<!DOCTYPE html>
<html>
<head><title>Receipt ${session.id}</title></head>
<body>
  <h2>Payment Receipt</h2>
  <p><strong>Customer:</strong> ${customerEmail}</p>
  <p><strong>Amount Paid:</strong> $${amountPaid}</p>
  <p><strong>Session ID:</strong> ${session.id}</p>
  <p><strong>Status:</strong> Completed / Active</p>
  <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
</body>
</html>`;

        await uploadReportToDrive(googleToken, siteName, fileName, htmlContent);
        console.log(`[Stripe Webhook]: Saved receipt for ${customerEmail} to Google Drive.`);
      } catch (err) {
        console.error('[Stripe Webhook]: Google Drive receipt logging failed:', err);
      }
    }

    // Helper to credit affiliate with 10% commission on the purchase price
    async function creditAffiliate(affiliateId, amountPaid) {
      if (!firebaseProjectId || !affiliateId) return;

      const commissionRate = 0.10;
      const commissionAmount = amountPaid * commissionRate;
      const docId = affiliateId.includes('@') ? affiliateId.replace(/[@.]/g, '_') : affiliateId;
      const userUrl = `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/users/${docId}?key=${firestoreApiKey}`;

      try {
        const res = await fetch(userUrl);
        let currentPending = 0;
        let currentEarned = 0;
        let referredCount = 0;

        if (res.ok) {
          const userData = await res.json();
          const fields = userData.fields || {};
          currentPending = parseFloat(fields.pendingBalance?.stringValue || fields.pendingBalance?.doubleValue || '0') || 0;
          currentEarned = parseFloat(fields.totalEarned?.stringValue || fields.totalEarned?.doubleValue || '0') || 0;
          referredCount = parseInt(fields.referredCount?.stringValue || fields.referredCount?.integerValue || '0') || 0;
        }

        const newPending = currentPending + commissionAmount;
        const newEarned = currentEarned + commissionAmount;
        const newReferred = referredCount + 1;

        const patchFields = {
          pendingBalance: { stringValue: String(newPending.toFixed(2)) },
          totalEarned: { stringValue: String(newEarned.toFixed(2)) },
          referredCount: { stringValue: String(newReferred) }
        };

        const updateUrl = `${userUrl}&updateMask.fieldPaths=pendingBalance&updateMask.fieldPaths=totalEarned&updateMask.fieldPaths=referredCount`;
        await fetch(updateUrl, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: patchFields })
        });

        // Record commission log
        const commissionUrl = `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/affiliate_commissions?key=${firestoreApiKey}`;
        await fetch(commissionUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              affiliateId: { stringValue: affiliateId },
              amountPaid: { stringValue: String(amountPaid.toFixed(2)) },
              commissionAmount: { stringValue: String(commissionAmount.toFixed(2)) },
              timestamp: { stringValue: new Date().toISOString() }
            }
          })
        });

        console.log(`[Stripe Webhook]: Credited affiliate ${affiliateId} with commission $${commissionAmount.toFixed(2)}`);
      } catch (err) {
        console.error('[Stripe Webhook]: Failed to credit affiliate:', affiliateId, err);
      }
    }

    // Helper to decrement event inventory for tickets/packages
    async function decrementEventInventory(firebaseProjectId, firestoreApiKey, eventId, cartItems) {
      if (!firebaseProjectId || !firestoreApiKey || !eventId || !cartItems || !cartItems.length) return;
      const eventUrl = `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/events/${eventId}?key=${firestoreApiKey}`;

      try {
        const res = await fetch(eventUrl);
        if (!res.ok) return;

        const eventData = await res.json();
        const fields = eventData.fields || {};
        let eventUpdated = false;

        if (fields.ticketTypes && fields.ticketTypes.arrayValue && fields.ticketTypes.arrayValue.values) {
          const tValues = fields.ticketTypes.arrayValue.values;
          for (const item of cartItems) {
            if (item.type === 'ticket') {
              const match = tValues.find(v => {
                const f = v.mapValue?.fields || {};
                return f.id?.stringValue === item.id;
              });
              if (match) {
                const f = match.mapValue.fields;
                const currentSold = parseInt(f.sold?.integerValue || f.sold?.stringValue || '0', 10);
                f.sold = { integerValue: String(currentSold + item.quantity) };
                eventUpdated = true;
              }
            }
          }
        }

        if (fields.vendorPackages && fields.vendorPackages.arrayValue && fields.vendorPackages.arrayValue.values) {
          const vValues = fields.vendorPackages.arrayValue.values;
          for (const item of cartItems) {
            if (item.type === 'vendor_booth') {
              const match = vValues.find(v => {
                const f = v.mapValue?.fields || {};
                return f.id?.stringValue === item.id;
              });
              if (match) {
                const f = match.mapValue.fields;
                const currentCapacity = parseInt(f.capacity?.integerValue || f.capacity?.stringValue || '0', 10);
                const currentSold = parseInt(f.sold?.integerValue || f.sold?.stringValue || '0', 10);
                f.capacity = { integerValue: String(Math.max(0, currentCapacity - item.quantity)) };
                f.sold = { integerValue: String(currentSold + item.quantity) };
                eventUpdated = true;
              }
            }
          }
        }

        if (fields.sponsorshipPackages && fields.sponsorshipPackages.arrayValue && fields.sponsorshipPackages.arrayValue.values) {
          const sValues = fields.sponsorshipPackages.arrayValue.values;
          for (const item of cartItems) {
            if (item.type === 'sponsorship') {
              const match = sValues.find(v => {
                const f = v.mapValue?.fields || {};
                return f.id?.stringValue === item.id;
              });
              if (match) {
                const f = match.mapValue.fields;
                const currentCapacity = parseInt(f.capacity?.integerValue || f.capacity?.stringValue || '0', 10);
                const currentSold = parseInt(f.sold?.integerValue || f.sold?.stringValue || '0', 10);
                f.capacity = { integerValue: String(Math.max(0, currentCapacity - item.quantity)) };
                f.sold = { integerValue: String(currentSold + item.quantity) };
                eventUpdated = true;
              }
            }
          }
        }

        if (eventUpdated) {
          const patchUrl = `${eventUrl}&updateMask.fieldPaths=ticketTypes&updateMask.fieldPaths=vendorPackages&updateMask.fieldPaths=sponsorshipPackages`;
          await fetch(patchUrl, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fields })
          });
          console.log(`[Stripe Webhook]: Decremented inventory for event ${eventId}`);
        }
      } catch (err) {
        console.error('[Stripe Webhook]: Failed to decrement event inventory:', err);
      }
    }

    // Helper to fulfill event registration
    async function handleEventFulfillment(session) {
      const customerEmail = session.customer_email || session.customer_details?.email;
      const eventId = session.metadata?.eventId;
      const userId = session.metadata?.userId || 'guest';
      const cartItemsStr = session.metadata?.cartItems;

      if (!eventId || !cartItemsStr) return;

      let cartItems = [];
      try {
        cartItems = JSON.parse(cartItemsStr);
      } catch (e) {
        console.error('[Stripe Webhook]: Failed to parse cart items', e);
        return;
      }

      if (!firebaseProjectId || !firestoreApiKey) return;

      // 1. Create digital registration record
      const regId = 'reg_' + crypto.randomUUID().substring(0, 8);
      const regUrl = `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/registrations/${regId}?key=${firestoreApiKey}`;
      const accessCode = 'EVT-' + Math.random().toString(36).substring(2, 8).toUpperCase();

      const regFields = {
        id: { stringValue: regId },
        eventId: { stringValue: eventId },
        userId: { stringValue: userId },
        email: { stringValue: customerEmail },
        accessCode: { stringValue: accessCode },
        qrPayload: { stringValue: `FOUNDATION-PASS:${accessCode}` },
        cartItems: { stringValue: cartItemsStr },
        status: { stringValue: 'Confirmed' },
        createdAt: { stringValue: new Date().toISOString() }
      };

      try {
        await fetch(regUrl, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: regFields })
        });
        console.log(`[Stripe Webhook]: Saved event registration ${regId} for ${customerEmail}`);
      } catch (err) {
        console.error('[Stripe Webhook]: Failed to save event registration:', err);
      }

      // 2. Decrement inventory
      await decrementEventInventory(firebaseProjectId, firestoreApiKey, eventId, cartItems);

      // 3. Lead Score Boost (+50)
      try {
        const userDocUrl = `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/users/${customerEmail.replace(/[@.]/g, '_')}?key=${firestoreApiKey}`;
        const userRes = await fetch(userDocUrl);
        let currentLeadScore = 0;
        if (userRes.ok) {
          const userData = await userRes.json();
          currentLeadScore = parseInt(userData.fields?.leadScore?.stringValue || userData.fields?.leadScore?.integerValue || '0', 10);
        }
        await updateFirestoreUser(customerEmail, { leadScore: String(currentLeadScore + 50) });
        console.log(`[Stripe Webhook]: Boosted lead score for ${customerEmail} to ${currentLeadScore + 50}`);
      } catch (scoreErr) {
        console.warn('[Stripe Webhook]: Failed to boost lead score:', scoreErr);
      }

      // 4. Trigger Email and pre-event drip sequences via Serverless Workflow trigger API
      try {
        const baseUrl = new URL(request.url).origin;
        const internalToken = env.ADMIN_TOKEN || env.ADMIN_API_KEY || env.FOUNDATION_ADMIN_KEY || '';
        const wfHeaders = { 'Content-Type': 'application/json' };
        if (internalToken) wfHeaders['X-Admin-Token'] = internalToken;

        await fetch(`${baseUrl}/api/workflow-trigger`, {
          method: 'POST',
          headers: wfHeaders,
          body: JSON.stringify({
            type: 'marketing_workflow',
            triggerType: 'event_registered',
            userData: {
              email: customerEmail,
              eventId: eventId,
              accessCode: accessCode,
              cartItems: cartItems
            }
          })
        });
      } catch (workflowErr) {
        console.warn('[Stripe Webhook]: Failed to dispatch event marketing trigger:', workflowErr);
      }
    }

    // Helper to trigger post-checkout digital asset delivery
    async function handleFulfillment(session) {
      const customerEmail = session.customer_email || session.customer_details?.email;
      const customerName = session.customer_details?.name || 'Valued Member';

      const fileId = session.metadata?.fileId;
      const fileName = session.metadata?.fileName || 'Digital-Product.pdf';

      if (!fileId || !customerEmail) return;

      const baseUrl = new URL(request.url).origin;
      const token = crypto.randomUUID().replace(/-/g, '');
      const downloadUrl = `${baseUrl}/api/download?fileId=${encodeURIComponent(fileId)}&email=${encodeURIComponent(customerEmail)}&token=${encodeURIComponent(token)}`;

      try {
        // 1. Persist one-time download token in Firestore `downloads/dl_${token}` so /api/download can redeem it
        if (firebaseProjectId && firestoreApiKey) {
          const dlUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}/databases/(default)/documents/downloads/dl_${encodeURIComponent(token)}?key=${encodeURIComponent(firestoreApiKey)}`;
          const fsHeaders = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
          await fetch(dlUrl, {
            method: 'PATCH',
            headers: fsHeaders,
            body: JSON.stringify({
              fields: {
                status: { stringValue: 'ACTIVE' },
                fileId: { stringValue: String(fileId) },
                fileName: { stringValue: String(fileName) },
                userEmail: { stringValue: String(customerEmail) },
                sessionId: { stringValue: String(session.id || '') },
                createdAt: { stringValue: new Date().toISOString() }
              }
            })
          });
        }

        // 2. Dispatch fulfillment email via /api/send-email using internal admin token
        const internalToken = env.ADMIN_TOKEN || env.ADMIN_API_KEY || env.FOUNDATION_ADMIN_KEY || '';
        const emailHeaders = { 'Content-Type': 'application/json' };
        if (internalToken) emailHeaders['X-Admin-Token'] = internalToken;

        await fetch(`${baseUrl}/api/send-email`, {
          method: 'POST',
          headers: emailHeaders,
          body: JSON.stringify({
            to: customerEmail,
            subject: `Your Digital Download: ${fileName}`,
            html: `<p>Hi ${customerName},</p><p>Thank you for your purchase! Use your secure one-time link below to download <strong>${fileName}</strong>:</p><p><a href="${downloadUrl}">${downloadUrl}</a></p>`,
            text: `Hi ${customerName}, download your purchase (${fileName}) here: ${downloadUrl}`
          })
        });
      } catch (fulfillmentErr) {
        console.error('[Stripe Webhook]: Fulfillment failed for session:', session.id, fulfillmentErr);
      }
    }

    // Handle Webhook Events
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const customerEmail = session.customer_email || session.customer_details?.email;
        let assignedRole = String(session.metadata?.role || 'member').toLowerCase();
        // Security: Prevent privilege escalation. Purchases never grant admin or editor access.
        if (['admin', 'editor', 'subscriber'].includes(assignedRole)) {
          assignedRole = 'member';
        }
        const affiliateId = session.metadata?.affiliateId;
        const amountPaid = (session.amount_total || 2900) / 100;

        if (session.metadata?.type === 'event_registration') {
          // Event Registration Flow
          await handleEventFulfillment(session);
        } else {
          // 1. Auto-elevate user role from subscriber to member in Firestore/contentDB & set isAdmin accordingly
          const isAdminValue = 'false';
          const userPatch = {
            role: assignedRole,
            paymentStatus: 'Active',
            isAdmin: isAdminValue,
            stripeCustomerId: session.customer || '',
            stripeSubscriptionId: session.subscription || ''
          };
          if (affiliateId) {
            userPatch.referredBy = affiliateId;
          }

          await updateFirestoreUser(customerEmail, userPatch);
          console.log(`[Stripe Webhook]: Auto-elevated ${customerEmail} to role: ${assignedRole} (isAdmin: ${isAdminValue})`);

          // 2. Log payment receipt in Google Drive ([Site Name] / Reports / YYYY / MM /)
          await logReceiptToDrive(session);

          // 3. Credit Affiliate if applicable
          if (affiliateId) {
            await creditAffiliate(affiliateId, amountPaid);
          }

          // 4. Process Digital Fulfillment if file attached
          await handleFulfillment(session);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        const customerEmail = invoice.customer_email || invoice.customer_name;

        // Mark user payment status as past_due without instantly revoking access or downgrading role
        await updateFirestoreUser(customerEmail, {
          paymentStatus: 'past_due',
          lastPaymentFailure: new Date().toISOString()
        });
        console.log(`[Stripe Webhook]: Marked ${customerEmail} payment status as past_due.`);
        break;
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        const customerEmail = sub.metadata?.email || sub.customer_email;

        // Downgrade user role back to subscriber
        await updateFirestoreUser(customerEmail, {
          role: 'subscriber',
          isAdmin: 'false',
          paymentStatus: 'canceled'
        });
        console.log(`[Stripe Webhook]: Downgraded ${customerEmail} back to subscriber due to canceled subscription.`);
        break;
      }
    }

    return new Response(JSON.stringify({ received: true }), { 
      status: 200, 
      headers: { 'Content-Type': 'application/json' } 
    });

  } catch (err) {
    console.error('[Stripe Webhook]: Unhandled error:', err);
    return new Response(JSON.stringify({ error: err.message || 'Internal server error' }), { 
      status: 400, 
      headers: { 'Content-Type': 'application/json' } 
    });
  }
}
