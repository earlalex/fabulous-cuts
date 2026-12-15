// functions/api/download.js
import { getFirestoreAdminHeaders, getGoogleDriveAccessToken } from '../../utils/firebase-admin-edge.js';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{5,128}$/;

export function sanitizeDownloadFilename(rawName, fallback = 'downloaded-asset') {
  if (typeof rawName !== 'string' || !rawName.trim()) return fallback;
  // Strip path segments, control characters, quotes, semicolons, and unsafe header bytes
  const basename = rawName.split(/[\\/]/).pop() || '';
  const cleaned = basename
    .replace(/[\r\n\t\x00-\x1f\x7f]/g, '')
    .replace(/["';<>|:*?]/g, '')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .trim()
    .slice(0, 120);
  if (!cleaned || cleaned === '.' || cleaned === '..') return fallback;
  return cleaned;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const fileId = (url.searchParams.get('fileId') || '').trim();
  const userEmail = (url.searchParams.get('email') || '').trim();
  const token = (url.searchParams.get('token') || '').trim();

  if (!fileId || !userEmail || !token) {
    console.error('[Download API]: Missing required parameters');
    return new Response('Invalid or missing download parameters.', { status: 400 });
  }

  // Prevent path traversal / SSRF via malformed fileId or token
  if (!SAFE_ID_REGEX.test(fileId) || !SAFE_ID_REGEX.test(token)) {
    return new Response('Malformed fileId or download token.', { status: 400 });
  }

  // Unified Environment Variable Law: strictly read FIREBASE_PROJECT_ID and FIREBASE_API_KEY
  const firebaseProjectId = env?.FIREBASE_PROJECT_ID;
  const firestoreApiKey = env?.FIREBASE_API_KEY;

  if (!firebaseProjectId || !firestoreApiKey) {
    console.error('[Download API]: Firebase configuration missing');
    return new Response('Server configuration error.', { status: 500 });
  }

  try {
    // 1. Verify unique download token against Firestore document downloads/dl_${token}
    const tokenDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}/databases/(default)/documents/downloads/dl_${encodeURIComponent(token)}?key=${encodeURIComponent(firestoreApiKey)}`;
    const fsGetHeaders = await getFirestoreAdminHeaders(env);
    const tokenRes = await fetch(tokenDocUrl, Object.keys(fsGetHeaders).length ? { headers: fsGetHeaders } : undefined);

    if (!tokenRes.ok) {
      console.error('[Download API]: Download token lookup failed:', tokenRes.status);
      return new Response('Invalid, expired, or unknown download token.', { status: 403 });
    }

    const tokenDoc = await tokenRes.json();
    const fields = tokenDoc.fields || {};
    const docStatus = fields.status?.stringValue || '';
    const docFileId = fields.fileId?.stringValue || '';
    const docUserEmail = fields.userEmail?.stringValue || '';
    const docFileName = fields.fileName?.stringValue || url.searchParams.get('filename') || 'downloaded-asset';
    const docUpdateTime = tokenDoc.updateTime || '';

    if (docStatus !== 'ACTIVE' || docFileId !== fileId || docUserEmail.toLowerCase() !== userEmail.toLowerCase()) {
      console.error('[Download API]: Download token mismatch or status inactive:', docStatus);
      return new Response('Invalid or previously redeemed download token.', { status: 403 });
    }

    // 2. Perform atomic token redemption prior to fetching file from Drive using currentDocument.updateTime precondition
    const redeemUrl = docUpdateTime ? `${tokenDocUrl}&currentDocument.updateTime=${encodeURIComponent(docUpdateTime)}` : tokenDocUrl;
    const fsPatchHeaders = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
    const redeemRes = await fetch(redeemUrl, {
      method: 'PATCH',
      headers: fsPatchHeaders,
      body: JSON.stringify({
        fields: {
          ...fields,
          status: { stringValue: 'COMPLETED_AND_REVOKED' },
          downloadedAt: { stringValue: new Date().toISOString() }
        }
      })
    });

    if (!redeemRes.ok) {
      console.error('[Download API]: Atomic token redemption failed:', redeemRes.status);
      return new Response('Concurrent redemption error or expired token.', { status: 403 });
    }

    // 3. Fetch private digital deliverable directly from Google Workspace Drive API (Service Account RS256 OAuth2)
    const driveToken = await getGoogleDriveAccessToken(env);
    const driveRes = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`, {
      headers: { 'Authorization': `Bearer ${driveToken || env.GOOGLE_SERVICE_ACCOUNT_TOKEN || ''}` }
    });

    if (!driveRes.ok) {
      console.error('[Download API]: Drive fetch failed, reverting token status:', driveRes.status);
      await fetch(tokenDocUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            ...fields,
            status: { stringValue: 'ACTIVE' }
          }
        })
      }).catch(e => console.error('[Download API]: Revert token status failed:', e));

      return new Response('Download link expired or file unavailable.', { status: 403 });
    }

    // 4. Force browser auto-download via sanitized Content-Disposition header
    const safeFilename = sanitizeDownloadFilename(docFileName);
    const responseHeaders = new Headers(driveRes.headers);
    responseHeaders.set(
      'Content-Disposition',
      `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(safeFilename)}`
    );
    responseHeaders.set('X-Content-Type-Options', 'nosniff');

    return new Response(driveRes.body, {
      status: 200,
      headers: responseHeaders
    });
  } catch (err) {
    console.error('[Download API]: Unhandled error:', err);
    return new Response('Internal server error', { status: 500 });
  }
}