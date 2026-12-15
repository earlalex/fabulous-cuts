// functions/api/media.js
// High-Performance Hybrid Media Streaming Proxy (Cloudflare R2 Primary + Private Google Drive Fallback)
// - Full HTTP Range (206 Partial Content) support for instant Podcast / Radio / Video seeking across Safari, iOS, Chrome
// - Fail-closed security: blocks path traversal, private folders (Corporate Binder / Digital Downloads), and unapproved Editor drafts

import { getGoogleDriveAccessToken } from '../../utils/firebase-admin-edge.js';
import { getMediaAssetRecord, PRIVATE_KEY_PREFIXES } from '../../utils/drive-storage-edge.js';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{5,128}$/;

function isSafePublicR2Key(key) {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (!trimmed || trimmed.length > 512) return false;
  if (trimmed.startsWith('/') || trimmed.includes('..') || trimmed.includes('\\') || /[\x00-\x1f]/.test(trimmed)) {
    return false;
  }
  if (trimmed.includes('/Pending_Review/') || trimmed.startsWith('Pending_Review/')) {
    return false;
  }
  if (PRIVATE_KEY_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return false;
  }
  return true;
}

function parseSingleByteRange(rangeHeader, totalSize) {
  if (!rangeHeader || typeof rangeHeader !== 'string' || !Number.isFinite(totalSize) || totalSize <= 0) {
    return null;
  }
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;

  let start = match[1] === '' ? null : parseInt(match[1], 10);
  let end = match[2] === '' ? null : parseInt(match[2], 10);

  if (start === null && end === null) return null;
  if (start === null) {
    // Suffix range: bytes=-500
    const suffixLen = end;
    start = Math.max(0, totalSize - suffixLen);
    end = totalSize - 1;
  } else {
    if (end === null || end >= totalSize) end = totalSize - 1;
  }

  if (start < 0 || start >= totalSize || end < start) {
    return { invalid: true };
  }
  return { offset: start, length: end - start + 1, start, end };
}

async function handleR2MediaRequest(request, env, r2Key, isHead) {
  if (!isSafePublicR2Key(r2Key)) {
    return new Response('Forbidden media path.', { status: 403 });
  }
  if (!env?.MEDIA_BUCKET || typeof env.MEDIA_BUCKET.get !== 'function') {
    return new Response('R2 Media CDN bucket not bound on this deployment.', { status: 503 });
  }

  const rangeHeader = request.headers.get('Range');
  if (rangeHeader && typeof env.MEDIA_BUCKET.head === 'function') {
    const headObj = await env.MEDIA_BUCKET.head(r2Key);
    if (!headObj) {
      return new Response('Media asset not found.', { status: 404 });
    }
    const parsed = parseSingleByteRange(rangeHeader, headObj.size);
    if (parsed?.invalid) {
      return new Response('Requested Range Not Satisfiable', {
        status: 416,
        headers: { 'Content-Range': `bytes */${headObj.size}` }
      });
    }
    if (parsed) {
      const rangedObj = await env.MEDIA_BUCKET.get(r2Key, {
        range: { offset: parsed.offset, length: parsed.length }
      });
      if (!rangedObj) return new Response('Media asset not found.', { status: 404 });

      const headers = new Headers();
      headers.set('Content-Type', rangedObj.httpMetadata?.contentType || 'application/octet-stream');
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Content-Range', `bytes ${parsed.start}-${parsed.end}/${headObj.size}`);
      headers.set('Content-Length', String(parsed.length));
      headers.set('Cache-Control', rangedObj.httpMetadata?.cacheControl || 'public, max-age=31536000, immutable');
      headers.set('X-Content-Type-Options', 'nosniff');
      if (rangedObj.httpEtag) headers.set('ETag', rangedObj.httpEtag);

      return new Response(isHead ? null : rangedObj.body, { status: 206, headers });
    }
  }

  const obj = await env.MEDIA_BUCKET.get(r2Key);
  if (!obj) {
    return new Response('Media asset not found.', { status: 404 });
  }

  const headers = new Headers();
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Accept-Ranges', 'bytes');
  if (typeof obj.size === 'number') headers.set('Content-Length', String(obj.size));
  headers.set('Cache-Control', obj.httpMetadata?.cacheControl || 'public, max-age=31536000, immutable');
  headers.set('X-Content-Type-Options', 'nosniff');
  if (obj.httpEtag) headers.set('ETag', obj.httpEtag);

  return new Response(isHead ? null : obj.body, { status: 200, headers });
}

async function handleDriveMediaRequest(request, env, fileId, isHead) {
  if (!SAFE_ID_REGEX.test(fileId)) {
    return new Response('Invalid media ID.', { status: 400 });
  }

  // Fail-closed authorization check against Firestore media_assets/{fileId}:
  // Rejects private files (Corporate Binder, Digital Downloads, Inventory Ledger) and Pending_Review Editor drafts!
  const record = await getMediaAssetRecord(env, fileId);
  if (!record || record.isPrivate === true || record.status !== 'published') {
    return new Response('Media asset is private, pending approval, or unavailable.', { status: 403 });
  }

  // If this asset was mirrored to R2, serve from R2 for maximum speed and $0 Drive quota usage
  if (record.r2Key && env?.MEDIA_BUCKET && typeof env.MEDIA_BUCKET.get === 'function') {
    return handleR2MediaRequest(request, env, record.r2Key, isHead);
  }

  const driveToken = await getGoogleDriveAccessToken(env);
  if (!driveToken) {
    return new Response('Drive storage backend not configured.', { status: 503 });
  }

  const driveHeaders = { Authorization: `Bearer ${driveToken}` };
  const rangeHeader = request.headers.get('Range');
  if (rangeHeader) {
    driveHeaders['Range'] = rangeHeader;
  }

  const driveRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      method: isHead ? 'HEAD' : 'GET',
      headers: driveHeaders
    }
  );

  if (!driveRes.ok && driveRes.status !== 206) {
    return new Response('Upstream media unavailable.', { status: driveRes.status === 404 ? 404 : 502 });
  }

  const outHeaders = new Headers();
  outHeaders.set('Content-Type', record.mimeType || driveRes.headers.get('Content-Type') || 'application/octet-stream');
  outHeaders.set('Accept-Ranges', 'bytes');
  outHeaders.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  outHeaders.set('X-Content-Type-Options', 'nosniff');

  const contentLength = driveRes.headers.get('Content-Length');
  const contentRange = driveRes.headers.get('Content-Range');
  if (contentLength) outHeaders.set('Content-Length', contentLength);
  if (contentRange) outHeaders.set('Content-Range', contentRange);

  return new Response(isHead ? null : driveRes.body, {
    status: driveRes.status === 206 ? 206 : 200,
    headers: outHeaders
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const r2Key = (url.searchParams.get('r2') || '').trim();
  const fileId = (url.searchParams.get('id') || '').trim();

  if (r2Key) return handleR2MediaRequest(request, env, r2Key, false);
  if (fileId) return handleDriveMediaRequest(request, env, fileId, false);
  return new Response('Missing r2 or id parameter.', { status: 400 });
}

export async function onRequestHead(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const r2Key = (url.searchParams.get('r2') || '').trim();
  const fileId = (url.searchParams.get('id') || '').trim();

  if (r2Key) return handleR2MediaRequest(request, env, r2Key, true);
  if (fileId) return handleDriveMediaRequest(request, env, fileId, true);
  return new Response(null, { status: 400 });
}
