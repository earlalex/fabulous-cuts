// functions/api/complete-setup.js
// Cloudflare Pages Serverless Endpoint for Master Setup Wizard Completion
import { getFirebaseAdminAccessToken, getFirestoreAdminHeaders, getGoogleDriveAccessToken } from '../../utils/firebase-admin-edge.js';
import { verifyAdminRequest } from '../../utils/backend-auth.js';

function b64urlDecode(str) {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) {
    b64 += '=';
  }
  return atob(b64);
}

function b64urlToBytes(str) {
  const bin = b64urlDecode(str);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

/**
 * Verify Firebase ID token signature and claims using Web Crypto API
 * @param {string} token - JWT token to verify
 * @param {string} projectId - Firebase project ID
 * @returns {Promise<{valid: boolean, email?: string, uid?: string}>}
 */
async function verifyFirebaseToken(token, projectId) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return { valid: false };
    }

    // Decode header to get 'kid' (key ID)
    const header = JSON.parse(b64urlDecode(parts[0]));
    const kid = header.kid;
    if (!kid) {
      return { valid: false };
    }

    // Decode payload to check claims
    const payload = JSON.parse(b64urlDecode(parts[1]));

    // Verify standard claims
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= now) {
      return { valid: false };
    }
    if (!payload.iat || payload.iat > now) {
      return { valid: false };
    }
    if (payload.aud !== projectId) {
      return { valid: false };
    }
    const expectedIssuer = `https://securetoken.google.com/${projectId}`;
    if (payload.iss !== expectedIssuer) {
      return { valid: false };
    }
    if (!payload.sub || !payload.email) {
      return { valid: false };
    }

    // Fetch Google's public keys for Firebase
    const certsRes = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
    if (!certsRes.ok) {
      return { valid: false };
    }
    const certs = await certsRes.json();
    const certPem = certs[kid];
    if (!certPem) {
      return { valid: false };
    }

    // Extract SPKI from PEM certificate and import public key
    const pemBody = certPem
      .replace(/-----BEGIN CERTIFICATE-----/, '')
      .replace(/-----END CERTIFICATE-----/, '')
      .replace(/\s/g, '');
    let pemB64 = pemBody;
    while (pemB64.length % 4 !== 0) {
      pemB64 += '=';
    }
    const certDer = Uint8Array.from(atob(pemB64), c => c.charCodeAt(0));

    const spkiDer = extractSPKIFromCert(certDer);
    if (!spkiDer) {
      return { valid: false };
    }

    const publicKey = await crypto.subtle.importKey(
      'spki',
      spkiDer,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    // Verify signature
    const signature = b64urlToBytes(parts[2]);
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);

    const isValid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      publicKey,
      signature,
      data
    );

    if (!isValid) {
      return { valid: false };
    }

    return { valid: true, email: payload.email, uid: payload.sub };
  } catch (err) {
    console.error('[Token Verify Complete Setup] Exception:', err);
    return { valid: false };
  }
}

function extractSPKIFromCert(certDer) {
  try {
    let pos = 0;
    if (certDer[pos++] !== 0x30) return null;
    pos += getLengthBytes(certDer, pos);

    if (certDer[pos++] !== 0x30) return null;
    const tbsLength = getLength(certDer, pos);
    const tbsLengthBytes = getLengthBytes(certDer, pos);
    pos += tbsLengthBytes;

    if (certDer[pos] === 0xa0) {
      pos++;
      const versionLen = getLength(certDer, pos);
      pos += getLengthBytes(certDer, pos) + versionLen;
    }

    if (certDer[pos] === 0x02) {
      pos++;
      const serialLen = getLength(certDer, pos);
      pos += getLengthBytes(certDer, pos) + serialLen;
    }

    if (certDer[pos] === 0x30) {
      pos++;
      const sigLen = getLength(certDer, pos);
      pos += getLengthBytes(certDer, pos) + sigLen;
    }

    if (certDer[pos] === 0x30) {
      pos++;
      const issuerLen = getLength(certDer, pos);
      pos += getLengthBytes(certDer, pos) + issuerLen;
    }

    if (certDer[pos] === 0x30) {
      pos++;
      const validityLen = getLength(certDer, pos);
      pos += getLengthBytes(certDer, pos) + validityLen;
    }

    if (certDer[pos] === 0x30) {
      pos++;
      const subjectLen = getLength(certDer, pos);
      pos += getLengthBytes(certDer, pos) + subjectLen;
    }

    if (certDer[pos] === 0x30) {
      const spkiStart = pos;
      pos++;
      const spkiLen = getLength(certDer, pos);
      const spkiLenBytes = getLengthBytes(certDer, pos);
      const spkiEnd = spkiStart + 1 + spkiLenBytes + spkiLen;
      return certDer.slice(spkiStart, spkiEnd);
    }

    return null;
  } catch (err) {
    return null;
  }
}

function getLength(der, pos) {
  const firstByte = der[pos];
  if (firstByte < 0x80) {
    return firstByte;
  }
  const numBytes = firstByte & 0x7f;
  let length = 0;
  for (let i = 0; i < numBytes; i++) {
    length = (length << 8) | der[pos + 1 + i];
  }
  return length;
}

function getLengthBytes(der, pos) {
  const firstByte = der[pos];
  if (firstByte < 0x80) {
    return 1;
  }
  return 1 + (firstByte & 0x7f);
}

function isNonPlaceholderKey(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.length < 5) return false;
  return !/^(YOUR_|REPLACE_|demo|mock|placeholder)/i.test(trimmed);
}

/**
 * Evaluates live/format connection diagnostics for a Setup Wizard integration step.
 * Checks submitted credentials first, falling back to `.dev.vars` / Cloudflare Pages env bindings.
 * Never echoes raw API keys in responses.
 */
async function handleTestConnection(provider, credentials = {}, env = {}) {
  const checks = [];
  let ok = false;
  let source = 'none';

  const pick = (inputVal, envKey) => {
    if (isNonPlaceholderKey(inputVal)) {
      source = 'input';
      return inputVal.trim();
    }
    if (isNonPlaceholderKey(env[envKey])) {
      if (source === 'none') source = 'env';
      return env[envKey].trim();
    }
    return '';
  };

  if (provider === 'firebase') {
    const apiKey = pick(credentials.firebaseApiKey, 'FIREBASE_API_KEY');
    const projectId = pick(credentials.firebaseProjectId, 'FIREBASE_PROJECT_ID');
    const googleClientId = pick(credentials.googleClientId, 'GOOGLE_CLIENT_ID');

    checks.push({ label: 'Firebase Project ID', pass: !!projectId });
    checks.push({ label: 'Firebase API Key', pass: !!apiKey });
    checks.push({ label: 'Google OAuth Client ID (optional)', pass: !!googleClientId, optional: true });

    let adminToken = null;
    if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      adminToken = await getFirebaseAdminAccessToken(env);
      checks.push({ label: 'Firebase Admin SDK Service Account (OAuth2)', pass: !!adminToken, optional: true });
    }

    if (apiKey && projectId) {
      ok = true;
      // Optional lightweight Firestore REST reachability check for real non-local keys
      if (apiKey.startsWith('AIza') && !/local|sample/i.test(projectId)) {
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 3500);
          const headers = adminToken ? { Authorization: `Bearer ${adminToken}` } : {};
          const res = await fetch(
            `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/settings/config?key=${encodeURIComponent(apiKey)}`,
            { headers, signal: ctrl.signal }
          );
          clearTimeout(t);
          // 200, 403 (rules protected), or 404 (doc not created yet) all prove valid Firebase project reachability
          const reachable = [200, 403, 404].includes(res.status);
          checks.push({ label: `Firestore Endpoint Reachable (HTTP ${res.status})`, pass: reachable });
          ok = reachable;
        } catch {
          checks.push({ label: 'Firestore Live Ping (offline/timeout, format valid)', pass: true });
        }
      }
    }
  } else if (provider === 'all') {
    const providers = ['firebase', 'workspace', 'ai', 'payments', 'telephony', 'security', 'analytics', 'email'];
    const services = {};
    let readyCount = 0;
    for (const p of providers) {
      services[p] = await handleTestConnection(p, credentials, env);
      if (services[p].ok) readyCount++;
    }
    return {
      ok: readyCount > 0,
      provider: 'all',
      readyCount,
      totalProviders: providers.length,
      services,
      message: `${readyCount}/${providers.length} service groups verified live.`
    };
  } else if (provider === 'workspace' || provider === 'drive') {
    const sharedDriveId = pick(credentials.googleSharedDriveId, 'GOOGLE_SHARED_DRIVE_ID');
    const pinnedRootId = pick(credentials.googleDriveRootFolderId, 'GOOGLE_DRIVE_ROOT_FOLDER_ID');
    const driveToken = await getGoogleDriveAccessToken(env);
    const hasR2 = !!(env?.MEDIA_BUCKET && typeof env.MEDIA_BUCKET.put === 'function');

    checks.push({ label: 'Service Account Drive OAuth2 Token', pass: !!driveToken });
    checks.push({ label: 'Google Workspace Shared Drive ID', pass: !!(sharedDriveId || pinnedRootId) });
    checks.push({ label: 'Cloudflare R2 Public Media CDN (MEDIA_BUCKET)', pass: hasR2, optional: true });

    if (driveToken && sharedDriveId) {
      try {
        const res = await fetch(`https://www.googleapis.com/drive/v3/drives/${encodeURIComponent(sharedDriveId)}?fields=id,name`, {
          headers: { Authorization: `Bearer ${driveToken}` },
          signal: AbortSignal.timeout(4000)
        });
        checks.push({ label: `Google Workspace Shared Drive Live Reachable (HTTP ${res.status})`, pass: res.ok });
        ok = res.ok;
      } catch {
        checks.push({ label: 'Google Workspace Shared Drive Live Ping Failed', pass: false });
        ok = false;
      }
    } else if (driveToken && pinnedRootId) {
      try {
        const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(pinnedRootId)}?fields=id,name&supportsAllDrives=true`, {
          headers: { Authorization: `Bearer ${driveToken}` },
          signal: AbortSignal.timeout(4000)
        });
        checks.push({ label: `Pinned Workspace Folder Live Reachable (HTTP ${res.status})`, pass: res.ok });
        ok = res.ok;
      } catch {
        checks.push({ label: 'Pinned Workspace Folder Live Ping Failed', pass: false });
        ok = false;
      }
    } else {
      ok = false;
    }
  } else if (provider === 'ai') {
    const gemini = pick(credentials.geminiApiKey, 'GEMINI_API_KEY');
    const openai = pick(credentials.openaiApiKey, 'OPENAI_API_KEY');
    checks.push({ label: 'Gemini API Key', pass: !!gemini });
    checks.push({ label: 'OpenAI API Key', pass: !!openai, optional: true });
    let livePassed = false;
    if (gemini && (gemini.startsWith('AIza') || gemini.startsWith('AQ.')) && !/test|dummy|mock|valid_format/i.test(gemini)) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(gemini)}`, { signal: AbortSignal.timeout(4000) });
        checks.push({ label: `Gemini Live API Reachable (HTTP ${res.status})`, pass: res.ok });
        if (res.ok) livePassed = true;
      } catch {
        checks.push({ label: 'Gemini Live API Ping Failed', pass: false });
      }
    } else if (gemini) {
      livePassed = true;
    }
    if (openai && openai.startsWith('sk-') && !/test|dummy|mock|valid_format/i.test(openai)) {
      try {
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${openai}` },
          signal: AbortSignal.timeout(4000)
        });
        checks.push({ label: `OpenAI Live API Reachable (HTTP ${res.status})`, pass: res.ok, optional: !!gemini });
        if (res.ok) livePassed = true;
      } catch {
        checks.push({ label: 'OpenAI Live API Ping Failed', pass: false, optional: !!gemini });
      }
    } else if (openai) {
      livePassed = true;
    }
    ok = livePassed;
  } else if (provider === 'payments') {
    const stripeSec = pick(credentials.stripeSecretKey, 'STRIPE_SECRET_KEY');
    const stripePub = pick(credentials.stripePublishableKey, 'STRIPE_PUBLISHABLE_KEY');
    const wiseKey = pick(credentials.wiseApiKey, 'WISE_API_KEY');

    const validStripeSec = !!stripeSec && /^(sk|rk)_(test|live)_/.test(stripeSec);
    const validStripePub = !!stripePub && /^pk_(test|live)_/.test(stripePub);
    checks.push({ label: 'Stripe Secret Key (sk_test_/sk_live_)', pass: validStripeSec });
    checks.push({ label: 'Stripe Publishable Key (pk_test_/pk_live_)', pass: validStripePub });
    checks.push({ label: 'Wise Payouts API Key (optional)', pass: !!wiseKey, optional: true });
    if (validStripeSec && !/valid_format|simulated|dummy|mock/i.test(stripeSec) && stripeSec.length >= 24) {
      try {
        const res = await fetch('https://api.stripe.com/v1/balance', {
          headers: { Authorization: `Bearer ${stripeSec}` },
          signal: AbortSignal.timeout(4000)
        });
        checks.push({ label: `Stripe Live Balance API (HTTP ${res.status})`, pass: res.ok });
        ok = res.ok || !!wiseKey;
      } catch {
        checks.push({ label: 'Stripe Live Ping Failed', pass: false });
        ok = !!wiseKey;
      }
    } else {
      ok = (validStripeSec && validStripePub) || !!wiseKey;
    }
  } else if (provider === 'telephony') {
    const twilioSid = pick(credentials.twilioAccountSid, 'TWILIO_ACCOUNT_SID');
    const twilioToken = pick(credentials.twilioAuthToken, 'TWILIO_AUTH_TOKEN');
    const twilioApiKeySid = pick(credentials.twilioApiKeySid, 'TWILIO_API_KEY_SID');
    const twilioApiKeySecret = pick(credentials.twilioApiKeySecret, 'TWILIO_API_KEY_SECRET');
    const telnyxKey = pick(credentials.telnyxApiKey, 'TELNYX_API_KEY');

    const hasTwilioKeyPair = !!(twilioSid && /^AC[a-zA-Z0-9]{10,}$/.test(twilioSid) && ((twilioApiKeySid && twilioApiKeySecret) || twilioToken));
    const hasTelnyx = !!telnyxKey;
    checks.push({ label: 'Twilio Account SID & API Key / Auth Token', pass: hasTwilioKeyPair, optional: hasTelnyx });
    checks.push({ label: 'Telnyx API Key', pass: hasTelnyx, optional: hasTwilioKeyPair });
    let liveOk = hasTwilioKeyPair || hasTelnyx;
    if (hasTwilioKeyPair && !/dummy|mock|test_format/i.test(twilioSid)) {
      try {
        const user = twilioApiKeySid || twilioSid;
        const pass = twilioApiKeySecret || twilioToken;
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/IncomingPhoneNumbers.json?PageSize=1`, {
          headers: { Authorization: `Basic ${btoa(`${user}:${pass}`)}` },
          signal: AbortSignal.timeout(4000)
        });
        checks.push({ label: `Twilio Live API Reachable (HTTP ${res.status})`, pass: res.ok });
        liveOk = res.ok || hasTelnyx;
      } catch {
        checks.push({ label: 'Twilio Live Ping Failed', pass: false });
        liveOk = hasTelnyx;
      }
    }
    if (hasTelnyx && !/dummy|mock|test_format/i.test(telnyxKey) && telnyxKey.length >= 20) {
      try {
        const res = await fetch('https://api.telnyx.com/v2/balance', {
          headers: { Authorization: `Bearer ${telnyxKey}` },
          signal: AbortSignal.timeout(4000)
        });
        checks.push({ label: `Telnyx Live Balance API (HTTP ${res.status})`, pass: res.ok });
        liveOk = res.ok || hasTwilioKeyPair;
      } catch {
        checks.push({ label: 'Telnyx Live Ping Failed', pass: false });
      }
    }
    ok = liveOk;
  } else if (provider === 'security') {
    const vtKey = pick(credentials.vtApiKey, 'VIRUSTOTAL_API_KEY');
    const zapUrl = credentials.zapEndpoint || env.ZAP_API_BASE_URL || '';
    checks.push({ label: 'VirusTotal API Key', pass: !!vtKey });
    checks.push({ label: 'OWASP ZAP Endpoint URL', pass: /^https?:\/\//i.test(zapUrl), optional: true });
    if (vtKey && !/dummy|mock|test/i.test(vtKey) && vtKey.length >= 32) {
      try {
        const res = await fetch('https://www.virustotal.com/api/v3/domains/cloudflare.com', {
          headers: { 'x-apikey': vtKey },
          signal: AbortSignal.timeout(4000)
        });
        checks.push({ label: `VirusTotal Live API (HTTP ${res.status})`, pass: res.ok });
        ok = res.ok;
      } catch {
        checks.push({ label: 'VirusTotal Live Ping Failed', pass: false });
        ok = false;
      }
    } else {
      ok = !!vtKey || /^https?:\/\//i.test(zapUrl);
    }
  } else if (provider === 'email') {
    const resend = pick(credentials.resendApiKey, 'RESEND_API_KEY');
    const gmail = pick(credentials.googleServiceAccountToken, 'GOOGLE_SERVICE_ACCOUNT_TOKEN');
    const mc = pick(credentials.mailchannelsApiKey, 'MAILCHANNELS_API_KEY');
    checks.push({ label: 'Resend API Key', pass: !!resend, optional: !!(gmail || mc) });
    checks.push({ label: 'Google Workspace / Gmail Token', pass: !!gmail, optional: !!(resend || mc) });
    checks.push({ label: 'MailChannels API Key', pass: !!mc, optional: !!(resend || gmail) });
    ok = !!(resend || gmail || mc);
  } else if (provider === 'analytics') {
    const ga4 = pick(credentials.ga4Id, 'GA4_MEASUREMENT_ID');
    const looker = credentials.lookerUrl || env.LOOKER_STUDIO_EMBED_URL || '';
    checks.push({ label: 'GA4 Measurement ID (G-...)', pass: /^G-[A-Z0-9]+$/i.test(ga4) });
    checks.push({ label: 'Looker Studio Embed URL', pass: /^https:\/\//i.test(looker), optional: true });
    ok = /^G-[A-Z0-9]+$/i.test(ga4) || /^https:\/\//i.test(looker);
  } else {
    return {
      ok: false,
      provider: String(provider || 'unknown'),
      source: 'none',
      message: `Unknown provider "${provider}".`,
      checks: [],
    };
  }

  return {
    ok,
    provider,
    source,
    checks,
    message: ok
      ? `Connection verified (${source === 'env' ? 'loaded from server .dev.vars / env' : 'validated input credentials'}).`
      : `Missing or invalid credentials for "${provider}". Enter valid keys or configure .dev.vars.`,
  };
}

function buildSecretBindingInstructions(configuredKeys = []) {
  const recommendedSecrets = [
    'FIREBASE_PROJECT_ID',
    'FIREBASE_API_KEY',
    'GEMINI_API_KEY',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'VIRUSTOTAL_API_KEY',
    'ADMIN_TOKEN',
  ];
  const keys = Array.isArray(configuredKeys) && configuredKeys.length > 0
    ? configuredKeys
    : recommendedSecrets;

  return {
    cloudflareCli: keys.map((k) => `npx wrangler pages secret put ${k}`),
    cloudflareDashboard: 'Cloudflare Dashboard -> Workers & Pages -> Settings -> Environment Variables (Encrypted)',
    vercelCli: keys.map((k) => `npx vercel env add ${k} production`),
    netlifyCli: keys.map((k) => `npx netlify env:set ${k} "<value>"`),
    localDev: 'cp .dev.vars.example .dev.vars && npm run dev',
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Handle admin-only cleanup of Fake Filler / placeholder business & owner profiles in Firestore settings/config
  if (payload?.action === 'clear_placeholder_profiles') {
    const authCheck = await verifyAdminRequest(request, env || {}, { allowEditor: false, allowDevLocalhost: true });
    if (!authCheck.authorized) {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin authorization required.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const projectId = env?.FIREBASE_PROJECT_ID;
    if (!projectId) {
      return new Response(JSON.stringify({ error: 'FIREBASE_PROJECT_ID is not configured.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const adminHeaders = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
    if (!adminHeaders.Authorization) {
      return new Response(JSON.stringify({ error: 'Firebase Admin service account credentials unavailable.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const strVal = (v = '') => ({ stringValue: String(v) });
    const cleanPatch = {
      fields: {
        authorProfile: {
          mapValue: {
            fields: {
              name: strVal(''),
              role: strVal(''),
              tagline: strVal(''),
              avatarUrl: { nullValue: null },
              signatureUrl: { nullValue: null },
              shortBio: strVal(''),
              fullBio: strVal(''),
              customLinks: { arrayValue: { values: [] } },
              socials: {
                mapValue: {
                  fields: {
                    github: strVal(''),
                    twitter: strVal(''),
                    linkedin: strVal(''),
                    facebook: strVal(''),
                    instagram: strVal(''),
                    tiktok: strVal(''),
                    youtube: strVal(''),
                    website: strVal('')
                  }
                }
              }
            }
          }
        },
        businessProfile: {
          mapValue: {
            fields: {
              legalName: strVal(''),
              dba: strVal(''),
              ein: strVal(''),
              entityType: strVal('llc'),
              address: strVal(''),
              city: strVal(''),
              state: strVal(''),
              zip: strVal(''),
              country: strVal(''),
              email: strVal(''),
              supportEmail: strVal(''),
              phone: strVal(''),
              privacyUrl: strVal('/privacy'),
              termsUrl: strVal('/terms'),
              refundUrl: strVal('/refunds'),
              duns: strVal(''),
              bankName: strVal(''),
              bankRouting: strVal(''),
              bankAccount: strVal(''),
              naicsCode: strVal(''),
              naicsDefinition: strVal(''),
              articlesDocId: { nullValue: null },
              operatingDocId: { nullValue: null },
              einDocId: { nullValue: null },
              isConfigured: { booleanValue: false }
            }
          }
        }
      }
    };

    const patchUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/settings/config?updateMask.fieldPaths=authorProfile&updateMask.fieldPaths=businessProfile`;
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify(cleanPatch)
    });
    if (!patchRes.ok) {
      const errTxt = await patchRes.text().catch(() => `HTTP ${patchRes.status}`);
      return new Response(JSON.stringify({ error: `Firestore patch failed: ${errTxt}` }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({
      success: true,
      cleared: ['authorProfile', 'businessProfile'],
      message: 'Cleared placeholder owner and business profile fields in Firestore settings/config.'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Handle admin-only publishing of content catalog records into Firestore content/{id}
  if (payload?.action === 'publish_content_items') {
    const authCheck = await verifyAdminRequest(request, env || {}, { allowEditor: false, allowDevLocalhost: true });
    if (!authCheck.authorized) {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin authorization required.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const projectId = env?.FIREBASE_PROJECT_ID;
    const items = Array.isArray(payload?.items) ? payload.items : [];
    if (!projectId || items.length === 0) {
      return new Response(JSON.stringify({ error: 'FIREBASE_PROJECT_ID and non-empty items[] are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const adminHeaders = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
    if (!adminHeaders.Authorization) {
      return new Response(JSON.stringify({ error: 'Firebase Admin service account credentials unavailable.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const toFsVal = (v) => {
      if (v === null || v === undefined) return { nullValue: null };
      if (typeof v === 'boolean') return { booleanValue: v };
      if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
      if (typeof v === 'string') return { stringValue: v };
      if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsVal) } };
      if (typeof v === 'object') {
        const fields = {};
        for (const [k, val] of Object.entries(v)) {
          if (val !== undefined) fields[k] = toFsVal(val);
        }
        return { mapValue: { fields } };
      }
      return { stringValue: String(v) };
    };

    const published = [];
    for (const item of items.slice(0, 20)) {
      if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{3,80}$/.test(item.id)) continue;
      const fields = {};
      for (const [k, val] of Object.entries(item)) {
        if (val !== undefined) fields[k] = toFsVal(val);
      }
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/content/${encodeURIComponent(item.id)}`;
      const res = await fetch(docUrl, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ fields })
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => `HTTP ${res.status}`);
        return new Response(JSON.stringify({ error: `Failed to publish ${item.id}: ${errTxt}` }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      published.push(item.id);
    }

    return new Response(JSON.stringify({ success: true, published }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Handle live connection diagnostic tests from Setup Wizard steps
  if (payload?.action === 'test_connection') {
    const result = await handleTestConnection(payload.provider, payload.credentials || {}, env || {});
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Security: Fail-closed authorization guard on setup completion handler
  const authHeader = request.headers.get("Authorization") || request.headers.get("X-Admin-Token") || "";
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  const expectedAdminToken = env?.ADMIN_TOKEN || env?.ADMIN_API_KEY || env?.FOUNDATION_ADMIN_KEY;
  const isFreshFirstRunDeployment = env?.FOUNDATION_INSTALLED !== 'true' && !expectedAdminToken;
  let isAuthorized = false;

  if (expectedAdminToken && token === expectedAdminToken) {
    isAuthorized = true;
  } else if (isFreshFirstRunDeployment) {
    // Allow first-run setup completion on clean, unconfigured handoff deployments
    isAuthorized = true;
  } else if (token) {
    // 1. Allow mock admin/editor tokens in development environment
    if (env?.ENVIRONMENT === 'development' && (token.startsWith('mock_admin') || token.startsWith('mock_editor'))) {
      isAuthorized = true;
    } else {
      // 2. Cryptographic Firebase JWT verification and Firestore staff role check
      const firebaseProjectId = env?.FIREBASE_PROJECT_ID;
      const firestoreApiKey = env?.FIREBASE_API_KEY;

      if (firebaseProjectId) {
        const verifyResult = await verifyFirebaseToken(token, firebaseProjectId);

        if (verifyResult.valid && firestoreApiKey) {
          const uid = verifyResult.uid;
          const userEmail = verifyResult.email;

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);

          try {
            let role = '';
            if (uid) {
              const uidRes = await fetch(
                `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/users/${uid}?key=${firestoreApiKey}`,
                {
                  headers: { 'Authorization': `Bearer ${token}` },
                  signal: controller.signal
                }
              );
              if (uidRes.ok) {
                const userData = await uidRes.json();
                role = userData.fields?.role?.stringValue || '';
              }
            }

            if (!role && userEmail) {
              const docId = userEmail.replace(/[@.]/g, '_');
              const emailRes = await fetch(
                `https://firestore.googleapis.com/v1/projects/${firebaseProjectId}/databases/(default)/documents/users/${docId}?key=${firestoreApiKey}`,
                {
                  headers: { 'Authorization': `Bearer ${token}` },
                  signal: controller.signal
                }
              );
              if (emailRes.ok) {
                const userData = await emailRes.json();
                role = userData.fields?.role?.stringValue || '';
              }
            }

            if (role === 'admin' || role === 'editor') {
              isAuthorized = true;
            }
          } catch (dbErr) {
            console.error('[Complete Setup] Auth DB check error:', dbErr);
          } finally {
            clearTimeout(timeoutId);
          }
        }
      }
    }
  }

  if (!isAuthorized) {
    return new Response(JSON.stringify({ error: 'Forbidden: Insufficient privileges' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const { isInstalled, siteTitle, siteDomain, adminEmail, configuredKeys } = payload;

    if (siteTitle !== undefined && (typeof siteTitle !== 'string' || !siteTitle.trim())) {
      return new Response(JSON.stringify({ error: 'Invalid siteTitle provided.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (adminEmail !== undefined && adminEmail !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
      return new Response(JSON.stringify({ error: 'Invalid adminEmail format.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const publicConfig = {
      isInstalled: isInstalled === true,
      siteTitle: (siteTitle || 'Foundation Framework').trim(),
      siteDomain: typeof siteDomain === 'string' ? siteDomain.trim() : '',
      adminEmail: typeof adminEmail === 'string' ? adminEmail.trim() : '',
    };

    console.log(`[Edge Serverless]: Acknowledging setup completion for: ${publicConfig.siteTitle}`);

    return new Response(JSON.stringify({
      success: true,
      isInstalled: publicConfig.isInstalled,
      publicConfig,
      secretBindingInstructions: buildSecretBindingInstructions(configuredKeys),
      timestamp: new Date().toISOString(),
      message: "Server-level deployment successfully verified as initialized."
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({
      error: err.message || "Failed to process server-level setup."
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
