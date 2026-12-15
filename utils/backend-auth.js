// utils/backend-auth.js
// Shared Web-Crypto Firebase JWT & Admin Token verification helper for Cloudflare Pages Functions

function b64urlDecode(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  return atob(b64);
}

function getLength(der, pos) {
  const firstByte = der[pos];
  if (firstByte < 0x80) return firstByte;
  const numBytes = firstByte & 0x7f;
  let length = 0;
  for (let i = 0; i < numBytes; i++) {
    length = (length << 8) | der[pos + 1 + i];
  }
  return length;
}

function getLengthBytes(der, pos) {
  const firstByte = der[pos];
  if (firstByte < 0x80) return 1;
  return 1 + (firstByte & 0x7f);
}

function extractSPKIFromCert(certDer) {
  try {
    let pos = 0;
    if (certDer[pos++] !== 0x30) return null;
    pos += getLengthBytes(certDer, pos);
    if (certDer[pos++] !== 0x30) return null;
    pos += getLengthBytes(certDer, pos);
    if (certDer[pos] === 0xa0) { pos++; const len = getLength(certDer, pos); pos += getLengthBytes(certDer, pos) + len; }
    if (certDer[pos] === 0x02) { pos++; const len = getLength(certDer, pos); pos += getLengthBytes(certDer, pos) + len; }
    if (certDer[pos] === 0x30) { pos++; const len = getLength(certDer, pos); pos += getLengthBytes(certDer, pos) + len; }
    if (certDer[pos] === 0x30) { pos++; const len = getLength(certDer, pos); pos += getLengthBytes(certDer, pos) + len; }
    if (certDer[pos] === 0x30) { pos++; const len = getLength(certDer, pos); pos += getLengthBytes(certDer, pos) + len; }
    if (certDer[pos] === 0x30) { pos++; const len = getLength(certDer, pos); pos += getLengthBytes(certDer, pos) + len; }
    if (certDer[pos] === 0x30) {
      const spkiStart = pos;
      pos++;
      const spkiLen = getLength(certDer, pos);
      const spkiLenBytes = getLengthBytes(certDer, pos);
      return certDer.slice(spkiStart, spkiStart + 1 + spkiLenBytes + spkiLen);
    }
    return null;
  } catch {
    return null;
  }
}

export function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyFirebaseJwt(token, projectId) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return { valid: false };

    const header = JSON.parse(b64urlDecode(parts[0]));
    if (!header.kid) return { valid: false };

    const payload = JSON.parse(b64urlDecode(parts[1]));
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= now || !payload.iat || payload.iat > now + 60) return { valid: false };
    if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) return { valid: false };
    if (!payload.sub || !payload.email) return { valid: false };

    const certsRes = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
    if (!certsRes.ok) return { valid: false };
    const certs = await certsRes.json();
    const certPem = certs[header.kid];
    if (!certPem) return { valid: false };

    const pemBody = certPem
      .replace(/-----BEGIN CERTIFICATE-----/, '')
      .replace(/-----END CERTIFICATE-----/, '')
      .replace(/\s/g, '');
    const certDer = Uint8Array.from(atob(pemBody), (c) => c.charCodeAt(0));
    const spkiDer = extractSPKIFromCert(certDer);
    if (!spkiDer) return { valid: false };

    const publicKey = await crypto.subtle.importKey(
      'spki',
      spkiDer,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const sigBin = b64urlDecode(parts[2]);
    const signature = Uint8Array.from(sigBin, (c) => c.charCodeAt(0));
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const isValid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, signature, data);
    if (!isValid) return { valid: false };

    return {
      valid: true,
      email: payload.email,
      uid: payload.sub,
      role: payload.role || payload.claims?.role || '',
      admin: payload.admin === true || payload.role === 'admin'
    };
  } catch {
    return { valid: false };
  }
}

/**
 * Verifies admin/editor authorization via ADMIN_TOKEN, local dev bypass, or cryptographic Firebase JWT + Firestore role lookup.
 */
export async function verifyAdminRequest(request, env = {}, { allowEditor = true, allowDevLocalhost = true } = {}) {
  const authHeader = request.headers.get('Authorization') || request.headers.get('X-Admin-Token') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  const expectedTokens = [env.ADMIN_TOKEN, env.ADMIN_API_KEY, env.FOUNDATION_ADMIN_KEY].filter(Boolean);
  if (token && expectedTokens.some((secret) => constantTimeEqual(token, secret))) {
    return { authorized: true, role: 'admin', via: 'admin_token' };
  }

  let hostname = '';
  try {
    hostname = new URL(request.url).hostname;
  } catch { /* ignore */ }
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
  const isDev = env.ENVIRONMENT === 'development';

  if (allowDevLocalhost && isDev) {
    if (token.startsWith('mock_editor')) {
      return allowEditor
        ? { authorized: true, role: 'editor', via: 'dev_mock' }
        : { authorized: false };
    }
    if (token.startsWith('mock_admin') || (!token && isLocal)) {
      return { authorized: true, role: 'admin', via: token ? 'dev_mock' : 'dev_local' };
    }
  }

  if (token && env.FIREBASE_PROJECT_ID) {
    const jwt = await verifyFirebaseJwt(token, env.FIREBASE_PROJECT_ID);
    if (jwt.valid) {
      if (jwt.admin || jwt.role === 'admin' || (allowEditor && jwt.role === 'editor')) {
        return { authorized: true, role: jwt.role || 'admin', email: jwt.email, uid: jwt.uid, via: 'firebase_claims' };
      }

      if (env.FIREBASE_API_KEY) {
        const projectId = encodeURIComponent(env.FIREBASE_PROJECT_ID);
        const apiKey = encodeURIComponent(env.FIREBASE_API_KEY);
        const headers = { Authorization: `Bearer ${token}` };

        try {
          // 1. Check settings/config adminEmails
          const cfgRes = await fetch(
            `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/config?key=${apiKey}`,
            { headers }
          );
          if (cfgRes.ok) {
            const cfgData = await cfgRes.json();
            const adminEmails = (cfgData.fields?.adminEmails?.arrayValue?.values || []).map((v) =>
              String(v.stringValue || '').toLowerCase()
            );
            if (adminEmails.includes(jwt.email.toLowerCase())) {
              return { authorized: true, role: 'admin', email: jwt.email, uid: jwt.uid, via: 'firestore_config' };
            }
          }

          // 2. Check users/{uid}
          const uidRes = await fetch(
            `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${encodeURIComponent(jwt.uid)}?key=${apiKey}`,
            { headers }
          );
          let role = '';
          if (uidRes.ok) {
            const userData = await uidRes.json();
            role = userData.fields?.role?.stringValue || '';
          }

          // 3. Fallback to users/{emailDocId} only when bound to matching uid
          if (!role && jwt.email) {
            const docId = jwt.email.replace(/[@.]/g, '_');
            const emailRes = await fetch(
              `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${encodeURIComponent(docId)}?key=${apiKey}`,
              { headers }
            );
            if (emailRes.ok) {
              const userData = await emailRes.json();
              const docUid = userData.fields?.uid?.stringValue || userData.fields?.firebaseUid?.stringValue || '';
              if (!docUid || docUid === jwt.uid) {
                role = userData.fields?.role?.stringValue || '';
              }
            }
          }

          if (role === 'admin' || (allowEditor && role === 'editor')) {
            return { authorized: true, role, email: jwt.email, uid: jwt.uid, via: 'firestore_user' };
          }
        } catch {
          return { authorized: false };
        }
      }
    }
  }

  return { authorized: false };
}

/**
 * Validates that a user-supplied URL is a public http(s) URL and not targeting private/metadata IPs (SSRF defense).
 */
export function isSafePublicHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^127\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
