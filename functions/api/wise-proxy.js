// functions/api/wise-proxy.js
// Admin-protected Cloudflare Pages Function proxying live Wise Business API operations
import { verifyAdminRequest } from '../../utils/backend-auth.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  const authCheck = await verifyAdminRequest(request, env, { allowEditor: false, allowDevLocalhost: true });
  if (!authCheck.authorized) {
    return new Response(JSON.stringify({ error: 'Forbidden: Admin authorization required for Wise Business API.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const wiseApiKey = env?.WISE_API_KEY;
  if (!wiseApiKey) {
    return new Response(JSON.stringify({ error: 'WISE_API_KEY is not configured in Cloudflare Pages secrets.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const action = body.action || 'list_profiles';
  const profileId = String(body.profileId || env?.WISE_PROFILE_ID || '').trim();
  const baseUrl = env?.WISE_SANDBOX === 'true' ? 'https://api.sandbox.transferwise.tech' : 'https://api.wise.com';
  const headers = {
    Authorization: `Bearer ${wiseApiKey}`,
    'Content-Type': 'application/json'
  };

  try {
    if (action === 'test_connection' || action === 'list_profiles') {
      const res = await fetch(`${baseUrl}/v1/profiles`, { headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return new Response(JSON.stringify({ success: false, error: data.message || `Wise HTTP ${res.status}` }), {
          status: res.status,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const profiles = Array.isArray(data)
        ? data.map((p) => ({ id: p.id, type: p.type, name: p.details?.name || p.details?.firstName || '' }))
        : [];
      return new Response(JSON.stringify({ success: true, activeProfileId: profileId || profiles[0]?.id || null, profiles }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!profileId) {
      return new Response(JSON.stringify({ error: 'WISE_PROFILE_ID is required for this operation.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (action === 'get_balances') {
      const res = await fetch(`${baseUrl}/v4/profiles/${encodeURIComponent(profileId)}/balances?types=STANDARD`, { headers });
      const data = await res.json().catch(() => ({}));
      return new Response(JSON.stringify(res.ok ? { success: true, profileId, balances: data } : { success: false, error: data.message || `Wise HTTP ${res.status}` }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (action === 'list_recipients') {
      const currencyParam = body.currency ? `&currency=${encodeURIComponent(String(body.currency).toUpperCase())}` : '';
      const res = await fetch(`${baseUrl}/v2/accounts?profile=${encodeURIComponent(profileId)}${currencyParam}`, { headers });
      const data = await res.json().catch(() => ({}));
      return new Response(JSON.stringify(res.ok ? { success: true, profileId, recipients: data.content || data } : { success: false, error: data.message || `Wise HTTP ${res.status}` }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (action === 'create_quote') {
      const sourceCurrency = String(body.sourceCurrency || 'USD').toUpperCase();
      const targetCurrency = String(body.targetCurrency || 'PHP').toUpperCase();
      const sourceAmount = Number(body.sourceAmount);
      if (!Number.isFinite(sourceAmount) || sourceAmount <= 0) {
        return new Response(JSON.stringify({ error: 'Valid positive sourceAmount is required.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const res = await fetch(`${baseUrl}/v3/profiles/${encodeURIComponent(profileId)}/quotes`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sourceCurrency,
          targetCurrency,
          sourceAmount,
          targetAccount: body.targetAccountId || undefined,
          payOut: 'BANK_TRANSFER'
        })
      });
      const data = await res.json().catch(() => ({}));
      return new Response(JSON.stringify(res.ok ? { success: true, quote: data } : { success: false, error: data.message || `Wise HTTP ${res.status}` }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (action === 'create_transfer') {
      const { targetAccountId, quoteUuid, reference } = body;
      if (!targetAccountId || !quoteUuid) {
        return new Response(JSON.stringify({ error: 'targetAccountId and quoteUuid are required to draft a Wise transfer.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      const res = await fetch(`${baseUrl}/v1/transfers`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          targetAccount: Number(targetAccountId),
          quoteUuid: String(quoteUuid),
          customerTransactionId: body.customerTransactionId || crypto.randomUUID(),
          details: { reference: String(reference || 'VA Payroll').slice(0, 35) }
        })
      });
      const data = await res.json().catch(() => ({}));
      return new Response(JSON.stringify(res.ok ? { success: true, transfer: data } : { success: false, error: data.message || `Wise HTTP ${res.status}` }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: `Unknown Wise action: ${action}` }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    console.error('[Wise Proxy Error]:', err);
    return new Response(JSON.stringify({ error: err.message || 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
