// utils/firebase-admin-edge.js
// Zero-dependency Web Crypto RS256 Service Account OAuth2 Token Minter for Cloudflare Pages Functions

const tokenCacheByKey = new Map();

function b64urlEncodeBytes(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlEncodeJson(obj) {
  return b64urlEncodeBytes(new TextEncoder().encode(JSON.stringify(obj)));
}

function pemToPkcs8Bytes(pem) {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/**
 * Mints and caches a short-lived Google OAuth2 Bearer token from a Service Account JSON string.
 * Supports custom scope and optional subject (for Google Workspace Domain-Wide Delegation).
 */
export async function mintGoogleServiceAccountToken(serviceAccountRaw, scope, subject = '') {
  if (!serviceAccountRaw || typeof serviceAccountRaw !== 'string') return null;

  const nowSec = Math.floor(Date.now() / 1000);
  try {
    const sa = JSON.parse(serviceAccountRaw);
    if (!sa.client_email || !sa.private_key) return null;

    const cacheKey = `${sa.client_email}|${scope}|${subject || ''}`;
    const cached = tokenCacheByKey.get(cacheKey);
    if (cached && cached.expiry > nowSec + 60) {
      return cached.token;
    }

    const tokenUri = sa.token_uri || 'https://oauth2.googleapis.com/token';
    const header = b64urlEncodeJson({ alg: 'RS256', typ: 'JWT' });
    const claimPayload = {
      iss: sa.client_email,
      scope,
      aud: tokenUri,
      iat: nowSec,
      exp: nowSec + 3600
    };
    if (subject) {
      claimPayload.sub = subject;
    }
    const claim = b64urlEncodeJson(claimPayload);

    const signingInput = `${header}.${claim}`;
    const pkcs8 = pemToPkcs8Bytes(sa.private_key);
    const key = await crypto.subtle.importKey(
      'pkcs8',
      pkcs8,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(signingInput));
    const assertion = `${signingInput}.${b64urlEncodeBytes(new Uint8Array(sigBuf))}`;

    const res = await fetch(tokenUri, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion
      })
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data.access_token) {
      tokenCacheByKey.set(cacheKey, {
        token: data.access_token,
        expiry: nowSec + (Number(data.expires_in) || 3600)
      });
      return data.access_token;
    }
    return null;
  } catch (err) {
    console.warn('[Firebase Admin Edge]: Token minting skipped:', err.message);
    return null;
  }
}

/**
 * Mints and caches a short-lived Google OAuth2 Bearer token from FIREBASE_SERVICE_ACCOUNT_JSON.
 * Returns null gracefully if FIREBASE_SERVICE_ACCOUNT_JSON is not bound.
 */
export async function getFirebaseAdminAccessToken(env, scope = 'https://www.googleapis.com/auth/datastore') {
  const raw = env?.FIREBASE_SERVICE_ACCOUNT_JSON;
  return mintGoogleServiceAccountToken(raw, scope);
}

/**
 * Mints a Google Drive API OAuth2 Bearer token using GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON
 * (falling back to FIREBASE_SERVICE_ACCOUNT_JSON), with optional GOOGLE_WORKSPACE_IMPERSONATE_EMAIL
 * for Domain-Wide Delegation, or legacy static GOOGLE_SERVICE_ACCOUNT_TOKEN fallback.
 */
export async function getGoogleDriveAccessToken(env) {
  const saRaw = env?.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON || env?.FIREBASE_SERVICE_ACCOUNT_JSON;
  const subject = (env?.GOOGLE_WORKSPACE_IMPERSONATE_EMAIL || '').trim();
  if (saRaw && typeof saRaw === 'string') {
    const minted = await mintGoogleServiceAccountToken(
      saRaw,
      'https://www.googleapis.com/auth/drive',
      subject
    );
    if (minted) return minted;
  }
  const legacyToken = (env?.GOOGLE_SERVICE_ACCOUNT_TOKEN || env?.GOOGLE_ACCESS_TOKEN || '').trim();
  return legacyToken || null;
}

/**
 * Returns the Service Account client_email configured for Drive/Firebase (safe to show in Admin setup hints).
 */
export function getConfiguredServiceAccountEmail(env) {
  const saRaw = env?.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON || env?.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!saRaw || typeof saRaw !== 'string') return '';
  try {
    const sa = JSON.parse(saRaw);
    return typeof sa.client_email === 'string' ? sa.client_email : '';
  } catch {
    return '';
  }
}

/**
 * Clears cached tokens (useful for unit tests).
 */
export function __resetServiceAccountTokenCacheForTests() {
  tokenCacheByKey.clear();
}

/**
 * Builds authenticated headers for server-side Firestore REST calls (uses Admin OAuth token if available).
 */
export async function getFirestoreAdminHeaders(env, baseHeaders = {}) {
  const token = await getFirebaseAdminAccessToken(env);
  if (token) {
    return { ...baseHeaders, Authorization: `Bearer ${token}` };
  }
  return { ...baseHeaders };
}
