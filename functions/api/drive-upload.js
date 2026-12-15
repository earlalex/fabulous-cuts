// functions/api/drive-upload.js
// Zero-Trust Brokered Upload, Approval Queue, Folder Bootstrap & Inventory Sync Endpoint
// - Authenticates every request via Firebase JWT (verifyAdminRequest)
// - Enforces strict Role-Based Folder Isolation (Editors -> content Pending_Review only; Owner/Admin -> full access)
// - Keeps Google Workspace Shared Drive 100% private; mirrors approved public assets to Cloudflare R2 (MEDIA_BUCKET)
// - Supports both fast direct multipart uploads (<=25 MB) and direct-to-Google Resumable Upload Sessions (>25 MB up to 2 GB)

import { verifyAdminRequest } from '../../utils/backend-auth.js';
import {
  getGoogleDriveAccessToken,
  getConfiguredServiceAccountEmail,
  getFirestoreAdminHeaders
} from '../../utils/firebase-admin-edge.js';
import {
  DRIVE_SLOT_POLICIES,
  validateUploadPolicy,
  resolveDrivePath,
  bootstrapWorkspaceFolders,
  uploadBytesToDrive,
  initDriveResumableSession,
  moveDriveFile,
  trashDriveFile,
  buildR2ObjectKey,
  buildPublicMediaUrl,
  mirrorBytesToR2,
  mirrorDriveFileToR2,
  saveMediaAssetRecord,
  getMediaAssetRecord,
  listPendingMediaAssets,
  recordUploadAuditLog,
  buildInventoryLedgerCsv
} from '../../utils/drive-storage-edge.js';

const DIRECT_UPLOAD_MAX_BYTES = 25 * 1024 * 1024; // 25 MB direct via Worker; larger uses Resumable Session
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{5,128}$/;

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function getAllowedSlotsForRole(role) {
  const r = String(role || '').toLowerCase();
  return Object.entries(DRIVE_SLOT_POLICIES)
    .filter(([, p]) => p.allowedRoles.includes(r))
    .map(([slot, p]) => ({
      slot,
      label: p.label,
      isPrivate: p.isPrivate === true,
      requiresOwnerApproval: r === 'editor' && typeof p.editorDraftSegments === 'function'
    }));
}

/**
 * GET /api/drive-upload
 * - ?action=status (Admin or Editor): checks Shared Drive, R2 binding, and allowed slots
 * - ?action=bootstrap_folders (Admin ONLY): creates the complete numbered 01_..07_ Workspace tree
 * - ?action=list_pending (Admin ONLY): lists all Editor drafts awaiting approval
 */
export async function onRequestGet(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env, { allowEditor: true });
  if (!auth.authorized) {
    return jsonResponse({ error: 'Unauthorized: Valid Admin or Editor session required.' }, 401);
  }

  const url = new URL(request.url);
  const action = (url.searchParams.get('action') || 'status').trim();

  if (action === 'status') {
    const driveToken = await getGoogleDriveAccessToken(env);
    const sharedDriveId = (env?.GOOGLE_SHARED_DRIVE_ID || '').trim();
    const pinnedRootId = (env?.GOOGLE_DRIVE_ROOT_FOLDER_ID || '').trim();
    const hasR2 = !!(env?.MEDIA_BUCKET && typeof env.MEDIA_BUCKET.put === 'function');
    const serviceAccountEmail = getConfiguredServiceAccountEmail(env);

    let sharedDriveReachable = false;
    let sharedDriveName = null;
    let driveError = null;

    if (driveToken && sharedDriveId) {
      try {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/drives/${encodeURIComponent(sharedDriveId)}?fields=id,name`,
          { headers: { Authorization: `Bearer ${driveToken}` } }
        );
        if (res.ok) {
          const data = await res.json();
          sharedDriveReachable = true;
          sharedDriveName = data.name || sharedDriveId;
        } else {
          driveError = `Shared Drive check returned HTTP ${res.status}. Ensure the Service Account is added as Content Manager on the Shared Drive.`;
        }
      } catch (err) {
        driveError = err.message;
      }
    } else if (driveToken && pinnedRootId) {
      try {
        const res = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(pinnedRootId)}?fields=id,name&supportsAllDrives=true`,
          { headers: { Authorization: `Bearer ${driveToken}` } }
        );
        if (res.ok) {
          const data = await res.json();
          sharedDriveReachable = true;
          sharedDriveName = data.name || pinnedRootId;
        } else {
          driveError = `Pinned Drive Root Folder check returned HTTP ${res.status}.`;
        }
      } catch (err) {
        driveError = err.message;
      }
    }

    return jsonResponse({
      ok: !!driveToken && (sharedDriveReachable || (!sharedDriveId && !pinnedRootId)),
      role: auth.role,
      driveTokenReady: !!driveToken,
      sharedDriveId: sharedDriveId || null,
      sharedDriveReachable,
      sharedDriveName,
      driveError,
      r2Enabled: hasR2,
      r2PublicBaseUrl: (env?.R2_PUBLIC_BASE_URL || '').trim() || null,
      serviceAccountEmail: auth.role === 'admin' ? serviceAccountEmail : undefined,
      allowedSlots: getAllowedSlotsForRole(auth.role)
    });
  }

  // All remaining GET actions are Owner/Admin ONLY
  if (auth.role !== 'admin') {
    return jsonResponse({ error: 'Forbidden: Workspace Owner/Admin privileges required.' }, 403);
  }

  if (action === 'bootstrap_folders') {
    try {
      const siteName = (url.searchParams.get('siteName') || '').trim();
      const result = await bootstrapWorkspaceFolders(env, siteName);
      return jsonResponse({ success: true, ...result });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Failed to bootstrap Workspace folders.' }, 500);
    }
  }

  if (action === 'list_pending') {
    try {
      const items = await listPendingMediaAssets(env);
      return jsonResponse({ success: true, pendingCount: items.length, items });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Failed to load pending review queue.' }, 500);
    }
  }

  return jsonResponse({ error: `Unknown GET action "${action}".` }, 400);
}

/**
 * POST /api/drive-upload
 * - multipart/form-data: Fast direct upload (<=25 MB) into Workspace Shared Drive (+ R2 mirror for Admin public slots)
 * - application/json:
 *    - action: "resumable_init"     -> Returns direct-to-Google resumable upload URI for large audio/video (>25 MB)
 *    - action: "resumable_finalize" -> Finalizes a completed resumable upload in Firestore & R2
 *    - action: "sync_inventory"     -> Admin-only Master_Inventory_Ledger.csv sync to 02_Products_&_Inventory/
 */
export async function onRequestPost(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env, { allowEditor: true });
  if (!auth.authorized) {
    return jsonResponse({ error: 'Unauthorized: Valid Admin or Editor session required.' }, 401);
  }

  const contentType = (request.headers.get('Content-Type') || '').toLowerCase();

  // --- MODE A: Direct Multipart Upload (<= 25 MB) ---
  if (contentType.includes('multipart/form-data')) {
    let formData;
    try {
      formData = await request.formData();
    } catch {
      return jsonResponse({ error: 'Malformed multipart/form-data upload payload.' }, 400);
    }

    const file = formData.get('file');
    const slot = String(formData.get('slot') || 'cms_media').trim();
    const siteName = String(formData.get('siteName') || '').trim();
    const contentId = String(formData.get('contentId') || '').trim();
    const courseId = String(formData.get('courseId') || '').trim();
    const lessonId = String(formData.get('lessonId') || '').trim();
    const title = String(formData.get('title') || '').trim();

    if (!file || typeof file.arrayBuffer !== 'function') {
      return jsonResponse({ error: 'Missing file in multipart upload.' }, 400);
    }

    const fileSize = Number(file.size) || 0;
    if (fileSize > DIRECT_UPLOAD_MAX_BYTES) {
      return jsonResponse({
        error: 'File exceeds 25 MB direct upload limit. Use resumable_init mode for large media.'
      }, 413);
    }

    const check = validateUploadPolicy({
      slot,
      role: auth.role,
      fileName: file.name || 'upload.bin',
      mimeType: file.type || 'application/octet-stream',
      fileSize,
      extra: { courseId, lessonId }
    });
    if (!check.ok) {
      return jsonResponse({ error: check.error }, check.status);
    }

    const driveToken = await getGoogleDriveAccessToken(env);
    if (!driveToken) {
      return jsonResponse({
        error: 'Google Workspace Drive is not connected on the server. Configure FIREBASE_SERVICE_ACCOUNT_JSON + GOOGLE_SHARED_DRIVE_ID.'
      }, 503);
    }

    try {
      const { folderId, sharedDriveId } = await resolveDrivePath(driveToken, env, check.segments, siteName);
      const bytes = await file.arrayBuffer();
      const folderPath = `${check.segments.join('/')}/${check.safeName}`;

      const driveFile = await uploadBytesToDrive(driveToken, {
        folderId,
        fileName: check.safeName,
        mimeType: check.mimeType,
        bytes,
        description: `Slot: ${slot} | UploadedBy: ${auth.email || auth.role} | Status: ${check.publishStatus}`,
        overwriteExisting: slot === 'inventory_ledger',
        sharedDriveId
      });

      // Mirror to Cloudflare R2 ONLY if: (1) NOT private AND (2) NOT an unapproved Editor draft!
      let r2Key = '';
      let r2Mirrored = false;
      if (!check.isPrivate && check.publishStatus === 'published') {
        const candidateKey = buildR2ObjectKey(check.segments, driveFile.id, check.safeName);
        r2Mirrored = await mirrorBytesToR2(env, {
          r2Key: candidateKey,
          bytes,
          mimeType: check.mimeType,
          driveFileId: driveFile.id,
          slot
        });
        if (r2Mirrored) r2Key = candidateKey;
      }

      const publicUrl = check.publishStatus === 'published'
        ? buildPublicMediaUrl({ env, r2Key, driveFileId: driveFile.id, isPrivate: check.isPrivate })
        : '';

      const nowIso = new Date().toISOString();
      const assetRecord = {
        id: driveFile.id,
        fileName: check.safeName,
        title: title || check.safeName,
        mimeType: check.mimeType,
        size: fileSize,
        slot,
        status: check.publishStatus,
        isPrivate: check.isPrivate,
        folderPath,
        publishedSegments: check.publishedSegments.join('/'),
        r2Key,
        r2Mirrored,
        src: publicUrl,
        driveWebViewLink: driveFile.webViewLink || `https://drive.google.com/file/d/${driveFile.id}/view`,
        contentId,
        uploadedByEmail: auth.email || '',
        uploadedByUid: auth.uid || '',
        uploadedByRole: auth.role,
        uploadedAt: nowIso
      };

      await saveMediaAssetRecord(env, assetRecord);
      await recordUploadAuditLog(env, {
        action: 'upload_direct',
        driveFileId: driveFile.id,
        slot,
        folderPath,
        status: check.publishStatus,
        isPrivate: check.isPrivate,
        r2Mirrored,
        actorEmail: auth.email || '',
        actorUid: auth.uid || '',
        actorRole: auth.role,
        timestamp: nowIso
      });

      return jsonResponse({
        success: true,
        id: driveFile.id,
        src: publicUrl,
        localPath: folderPath,
        folderPath,
        r2Key: r2Key || null,
        r2Mirrored,
        category: slot,
        status: check.publishStatus,
        requiresApproval: check.publishStatus === 'pending_review',
        isPrivate: check.isPrivate,
        driveWebViewLink: assetRecord.driveWebViewLink,
        uploadedAt: nowIso
      });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Workspace Drive upload failed.' }, 500);
    }
  }

  // --- MODE B: JSON Actions (Resumable Session Init/Finalize + Inventory Ledger Sync) ---
  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const action = String(payload?.action || '').trim();

  // 1. Initiate Resumable Direct-to-Google Upload Session (Large Podcasts / Radio Shows / Videos)
  if (action === 'resumable_init') {
    const slot = String(payload.slot || 'cms_media').trim();
    const check = validateUploadPolicy({
      slot,
      role: auth.role,
      fileName: payload.fileName || 'media.bin',
      mimeType: payload.mimeType || 'application/octet-stream',
      fileSize: Number(payload.fileSize) || 0,
      extra: { courseId: payload.courseId, lessonId: payload.lessonId }
    });
    if (!check.ok) {
      return jsonResponse({ error: check.error }, check.status);
    }

    const driveToken = await getGoogleDriveAccessToken(env);
    if (!driveToken) {
      return jsonResponse({ error: 'Google Workspace Drive is not connected on the server.' }, 503);
    }

    try {
      const { folderId } = await resolveDrivePath(driveToken, env, check.segments, payload.siteName || '');
      const origin = request.headers.get('Origin') || '';
      const uploadSessionUrl = await initDriveResumableSession(driveToken, {
        folderId,
        fileName: check.safeName,
        mimeType: check.mimeType,
        fileSize: Number(payload.fileSize) || 0,
        origin,
        description: `Slot: ${slot} | UploadedBy: ${auth.email || auth.role} | Status: ${check.publishStatus}`
      });

      return jsonResponse({
        success: true,
        uploadSessionUrl,
        safeName: check.safeName,
        folderPath: `${check.segments.join('/')}/${check.safeName}`,
        publishedSegments: check.publishedSegments.join('/'),
        status: check.publishStatus,
        isPrivate: check.isPrivate,
        slot
      });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Failed to initiate resumable upload.' }, 500);
    }
  }

  // 2. Finalize Resumable Upload (registers Firestore media_assets + optional R2 mirror for Admin)
  if (action === 'resumable_finalize') {
    const driveFileId = String(payload.driveFileId || '').trim();
    const slot = String(payload.slot || 'cms_media').trim();
    if (!SAFE_ID_REGEX.test(driveFileId)) {
      return jsonResponse({ error: 'Invalid driveFileId.' }, 400);
    }

    const check = validateUploadPolicy({
      slot,
      role: auth.role,
      fileName: payload.fileName || 'media.bin',
      mimeType: payload.mimeType || 'application/octet-stream',
      fileSize: Number(payload.fileSize) || 0,
      extra: { courseId: payload.courseId, lessonId: payload.lessonId }
    });
    if (!check.ok) {
      return jsonResponse({ error: check.error }, check.status);
    }

    const driveToken = await getGoogleDriveAccessToken(env);
    if (!driveToken) {
      return jsonResponse({ error: 'Google Workspace Drive is not connected on the server.' }, 503);
    }

    try {
      const metaRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?fields=id,name,mimeType,size,webViewLink&supportsAllDrives=true`,
        { headers: { Authorization: `Bearer ${driveToken}` } }
      );
      if (!metaRes.ok) {
        return jsonResponse({ error: 'Uploaded Drive file could not be verified.' }, 404);
      }
      const meta = await metaRes.json();

      // For published files under 50 MB when R2 is bound, mirror into R2 immediately;
      // larger streams serve cleanly via /api/media?id=<driveFileId> with HTTP Range + Edge cache.
      let r2Key = '';
      let r2Mirrored = false;
      const reportedSize = Number(meta.size || payload.fileSize || 0);
      if (!check.isPrivate && check.publishStatus === 'published' && reportedSize <= 50 * 1024 * 1024) {
        const candidateKey = buildR2ObjectKey(check.segments, driveFileId, check.safeName);
        r2Mirrored = await mirrorDriveFileToR2(driveToken, env, {
          driveFileId,
          r2Key: candidateKey,
          mimeType: meta.mimeType || check.mimeType,
          slot
        });
        if (r2Mirrored) r2Key = candidateKey;
      }

      const publicUrl = check.publishStatus === 'published'
        ? buildPublicMediaUrl({ env, r2Key, driveFileId, isPrivate: check.isPrivate })
        : '';

      const folderPath = `${check.segments.join('/')}/${check.safeName}`;
      const nowIso = new Date().toISOString();
      const assetRecord = {
        id: driveFileId,
        fileName: meta.name || check.safeName,
        title: String(payload.title || meta.name || check.safeName).trim(),
        mimeType: meta.mimeType || check.mimeType,
        size: reportedSize,
        slot,
        status: check.publishStatus,
        isPrivate: check.isPrivate,
        folderPath,
        publishedSegments: check.publishedSegments.join('/'),
        r2Key,
        r2Mirrored,
        src: publicUrl,
        driveWebViewLink: meta.webViewLink || `https://drive.google.com/file/d/${driveFileId}/view`,
        contentId: String(payload.contentId || '').trim(),
        uploadedByEmail: auth.email || '',
        uploadedByUid: auth.uid || '',
        uploadedByRole: auth.role,
        uploadedAt: nowIso
      };

      await saveMediaAssetRecord(env, assetRecord);
      await recordUploadAuditLog(env, {
        action: 'upload_resumable',
        driveFileId,
        slot,
        folderPath,
        status: check.publishStatus,
        isPrivate: check.isPrivate,
        r2Mirrored,
        actorEmail: auth.email || '',
        actorUid: auth.uid || '',
        actorRole: auth.role,
        timestamp: nowIso
      });

      return jsonResponse({
        success: true,
        id: driveFileId,
        src: publicUrl,
        localPath: folderPath,
        folderPath,
        r2Key: r2Key || null,
        r2Mirrored,
        category: slot,
        status: check.publishStatus,
        requiresApproval: check.publishStatus === 'pending_review',
        isPrivate: check.isPrivate,
        driveWebViewLink: assetRecord.driveWebViewLink,
        uploadedAt: nowIso
      });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Failed to finalize upload.' }, 500);
    }
  }

  // 3. Admin-Only Inventory Ledger Sync (02_Products_&_Inventory/Master_Inventory_Ledger.csv)
  if (action === 'sync_inventory') {
    if (auth.role !== 'admin') {
      return jsonResponse({ error: 'Forbidden: Only Workspace Owner/Admin can sync Inventory Ledger.' }, 403);
    }

    const driveToken = await getGoogleDriveAccessToken(env);
    if (!driveToken) {
      return jsonResponse({ error: 'Google Workspace Drive is not connected on the server.' }, 503);
    }

    try {
      let products = Array.isArray(payload.products) ? payload.products : [];
      const csvText = buildInventoryLedgerCsv(products);
      const { folderId, sharedDriveId } = await resolveDrivePath(
        driveToken,
        env,
        ['02_Products_&_Inventory'],
        payload.siteName || ''
      );

      const bytes = new TextEncoder().encode(csvText);
      const file = await uploadBytesToDrive(driveToken, {
        folderId,
        fileName: 'Master_Inventory_Ledger.csv',
        mimeType: 'text/csv',
        bytes,
        description: `Auto-synced Master Inventory Ledger (${products.length} products) at ${new Date().toISOString()}`,
        overwriteExisting: true,
        sharedDriveId
      });

      await recordUploadAuditLog(env, {
        action: 'sync_inventory_ledger',
        driveFileId: file.id,
        slot: 'inventory_ledger',
        folderPath: '02_Products_&_Inventory/Master_Inventory_Ledger.csv',
        status: 'published',
        isPrivate: true,
        productCount: products.length,
        actorEmail: auth.email || '',
        actorRole: auth.role,
        timestamp: new Date().toISOString()
      });

      return jsonResponse({
        success: true,
        id: file.id,
        productCount: products.length,
        folderPath: '02_Products_&_Inventory/Master_Inventory_Ledger.csv',
        driveWebViewLink: file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`,
        syncedAt: new Date().toISOString()
      });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Inventory ledger sync failed.' }, 500);
    }
  }

  return jsonResponse({ error: `Unknown POST action "${action}".` }, 400);
}

/**
 * PATCH /api/drive-upload (Workspace Owner / Admin ONLY)
 * Approves or rejects a quarantined Editor upload in Pending_Review/:
 * - action: "approve" -> Moves file from Pending_Review/ to published folder, mirrors to R2, updates Firestore
 * - action: "reject"  -> Trashes file in Drive, marks asset as rejected
 */
export async function onRequestPatch(context) {
  const { request, env } = context;
  const auth = await verifyAdminRequest(request, env, { allowEditor: false });
  if (!auth.authorized || auth.role !== 'admin') {
    return jsonResponse({ error: 'Forbidden: Only the Workspace Owner / Admin can approve or reject uploads.' }, 403);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const action = String(payload?.action || '').trim();
  const driveFileId = String(payload?.driveFileId || '').trim();
  if (!SAFE_ID_REGEX.test(driveFileId)) {
    return jsonResponse({ error: 'Valid driveFileId is required.' }, 400);
  }

  const driveToken = await getGoogleDriveAccessToken(env);
  if (!driveToken) {
    return jsonResponse({ error: 'Google Workspace Drive is not connected on the server.' }, 503);
  }

  const existing = await getMediaAssetRecord(env, driveFileId);
  if (!existing) {
    return jsonResponse({ error: 'Media asset record not found.' }, 404);
  }

  if (action === 'approve') {
    try {
      const targetSegments = String(existing.publishedSegments || '')
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);
      const fallbackPolicy = DRIVE_SLOT_POLICIES[existing.slot];
      const finalSegments = targetSegments.length > 0
        ? targetSegments
        : (fallbackPolicy ? fallbackPolicy.segments(String(new Date().getFullYear())) : ['05_Content_&_Media', 'Blog_&_Pages']);

      const { folderId } = await resolveDrivePath(driveToken, env, finalSegments, payload.siteName || '');
      const moved = await moveDriveFile(driveToken, driveFileId, folderId);

      // Mirror newly approved public file to R2 for instant streaming
      let r2Key = existing.r2Key || '';
      let r2Mirrored = !!existing.r2Mirrored;
      if (!existing.isPrivate && !r2Mirrored) {
        const candidateKey = buildR2ObjectKey(finalSegments, driveFileId, existing.fileName || 'asset.bin');
        r2Mirrored = await mirrorDriveFileToR2(driveToken, env, {
          driveFileId,
          r2Key: candidateKey,
          mimeType: existing.mimeType,
          slot: existing.slot
        });
        if (r2Mirrored) r2Key = candidateKey;
      }

      const publicUrl = buildPublicMediaUrl({
        env,
        r2Key,
        driveFileId,
        isPrivate: existing.isPrivate === true
      });
      const newFolderPath = `${finalSegments.join('/')}/${existing.fileName}`;
      const nowIso = new Date().toISOString();

      const updatedRecord = {
        ...existing,
        status: 'published',
        folderPath: newFolderPath,
        r2Key,
        r2Mirrored,
        src: publicUrl,
        driveWebViewLink: moved.webViewLink || existing.driveWebViewLink,
        approvedByEmail: auth.email || '',
        approvedAt: nowIso
      };
      await saveMediaAssetRecord(env, updatedRecord);

      // If linked to a draft Firestore content document, publish it & update its live streaming URL
      const linkedContentId = String(payload.contentId || existing.contentId || '').trim();
      if (linkedContentId && env.FIREBASE_PROJECT_ID && env.FIREBASE_API_KEY) {
        const contentUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/content/${encodeURIComponent(linkedContentId)}?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`;
        const fsHeaders = await getFirestoreAdminHeaders(env);
        const docRes = await fetch(contentUrl, Object.keys(fsHeaders).length ? { headers: fsHeaders } : undefined);
        if (docRes.ok) {
          const doc = await docRes.json();
          const fields = doc.fields || {};
          fields.status = { stringValue: 'published' };
          fields.approvedAt = { stringValue: nowIso };
          if (existing.slot === 'podcast_episode' || existing.slot === 'radio_show' || existing.slot === 'radio_jingle') {
            fields.audioUrl = { stringValue: publicUrl };
          } else if (existing.slot === 'podcast_artwork' || existing.slot === 'radio_artwork') {
            fields.cover = { stringValue: publicUrl };
          }
          if (fields.access?.mapValue?.fields) {
            const curVis = fields.access.mapValue.fields.visibility?.stringValue;
            if (curVis === 'draft') {
              fields.access.mapValue.fields.visibility = { stringValue: 'public' };
            }
          }
          const patchHeaders = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
          await fetch(contentUrl, {
            method: 'PATCH',
            headers: patchHeaders,
            body: JSON.stringify({ fields })
          }).catch(() => {});
        }
      }

      await recordUploadAuditLog(env, {
        action: 'approve_editor_upload',
        driveFileId,
        slot: existing.slot,
        folderPath: newFolderPath,
        r2Mirrored,
        actorEmail: auth.email || '',
        actorRole: auth.role,
        timestamp: nowIso
      });

      return jsonResponse({
        success: true,
        id: driveFileId,
        status: 'published',
        src: publicUrl,
        r2Mirrored,
        folderPath: newFolderPath
      });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Approval failed.' }, 500);
    }
  }

  if (action === 'reject') {
    try {
      await trashDriveFile(driveToken, driveFileId);
      const nowIso = new Date().toISOString();
      await saveMediaAssetRecord(env, {
        ...existing,
        status: 'rejected',
        rejectedByEmail: auth.email || '',
        rejectionReason: String(payload.reason || 'Rejected by Workspace Owner').slice(0, 300),
        rejectedAt: nowIso
      });
      await recordUploadAuditLog(env, {
        action: 'reject_editor_upload',
        driveFileId,
        slot: existing.slot,
        actorEmail: auth.email || '',
        actorRole: auth.role,
        timestamp: nowIso
      });
      return jsonResponse({ success: true, id: driveFileId, status: 'rejected' });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Rejection failed.' }, 500);
    }
  }

  return jsonResponse({ error: `Unknown PATCH action "${action}".` }, 400);
}
