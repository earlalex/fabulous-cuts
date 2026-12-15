// core/drive-upload.js
// Zero-Trust Server-Brokered Google Workspace Drive + Cloudflare R2 Upload Client
// - Never exposes Google Workspace tokens to the browser or Editors
// - Authenticates via the logged-in user's Firebase ID Token (JWT)
// - Automatically switches between fast Direct Upload (<=20 MB) and Direct-to-Google Resumable Upload (>20 MB)
// - Routes every file into the clean numbered Workspace folder taxonomy (01_..07_) with Editor Pending_Review quarantine

import { auth } from './auth.js';
import { store } from './store.js';
import { errorHandler } from './error-handler.js';
import { configManager } from './config.js';
import { scanFileLocally } from '../utils/securityScanner.js';
import { contentDB } from './db.js';

const RESUMABLE_THRESHOLD_BYTES = 20 * 1024 * 1024; // 20 MB

/**
 * Gets the current expected root folder name based on site config.
 */
export function getExpectedRootFolderName() {
  const siteConfig = configManager.current?.site || {};
  const companyName = siteConfig.companyName || configManager.current?.businessProfile?.legalName || 'Ascension Avenue Academy';
  const siteName = siteConfig.siteName || configManager.current?.siteTitle || 'Foundation';
  if (siteName.toLowerCase().includes(companyName.toLowerCase())) return siteName;
  return `${companyName} - ${siteName}`;
}

/**
 * Retrieves the logged-in user's Firebase ID Token (or dev mock token on localhost dev mode).
 */
async function getAuthBearerToken() {
  try {
    if (auth && auth.currentUser && typeof auth.currentUser.getIdToken === 'function') {
      const idToken = await auth.currentUser.getIdToken();
      if (idToken) return idToken;
    }
  } catch (err) {
    console.warn('[Drive Upload]: Failed to fetch Firebase ID token:', err.message);
  }

  // Local dev mode fallback (matches utils/backend-auth.js localhost dev mode)
  const role = store.state?.simulatedUserTier || store.state?.user?.role || '';
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    if (role === 'editor') return 'mock_editor_token';
    if (role === 'admin' || store.state?.user?.isAdmin) return 'mock_admin_token';
  }
  return '';
}

async function authorizedJsonFetch(url, options = {}) {
  const token = await getAuthBearerToken();
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with HTTP ${res.status}`);
  }
  return data;
}

/**
 * Legacy compatibility shim: Drive auth is now handled server-side via Workspace Shared Drive + Service Account.
 */
export async function authenticateGoogleDrive() {
  const status = await getDriveStorageStatus().catch(() => null);
  return status?.driveTokenReady ? 'server-managed-service-account' : null;
}

export async function getOrCreateSiteRootFolder() {
  const res = await bootstrapWorkspaceFolders().catch(() => null);
  return res?.rootFolderId || null;
}

/**
 * Checks Workspace Shared Drive + R2 Hybrid CDN status & the current user's allowed upload slots.
 */
export async function getDriveStorageStatus() {
  return authorizedJsonFetch('/api/drive-upload?action=status', { method: 'GET' });
}

/**
 * Admin-only: Creates the full numbered 01_..07_ Workspace folder tree inside the Shared Drive.
 */
export async function bootstrapWorkspaceFolders() {
  const siteName = encodeURIComponent(configManager.current?.siteTitle || 'Foundation');
  return authorizedJsonFetch(`/api/drive-upload?action=bootstrap_folders&siteName=${siteName}`, { method: 'GET' });
}

/**
 * Admin-only: Lists Editor uploads currently quarantined in Pending_Review/.
 */
export async function listPendingUploads() {
  return authorizedJsonFetch('/api/drive-upload?action=list_pending', { method: 'GET' });
}

/**
 * Admin-only: Approves an Editor upload, moving it from Pending_Review/ to live folder & mirroring to R2 CDN.
 */
export async function approvePendingUpload(driveFileId, contentId = '') {
  return authorizedJsonFetch('/api/drive-upload', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'approve',
      driveFileId,
      contentId,
      siteName: configManager.current?.siteTitle || 'Foundation'
    })
  });
}

/**
 * Admin-only: Rejects an Editor upload and moves it to Workspace Drive Trash.
 */
export async function rejectPendingUpload(driveFileId, reason = '') {
  return authorizedJsonFetch('/api/drive-upload', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'reject',
      driveFileId,
      reason
    })
  });
}

/**
 * Admin-only: Syncs all Firestore products & stock levels to 02_Products_&_Inventory/Master_Inventory_Ledger.csv.
 */
export async function syncInventoryToDrive(productsOverride = null) {
  const products = Array.isArray(productsOverride)
    ? productsOverride
    : await contentDB.getContentByType('product');
  return authorizedJsonFetch('/api/drive-upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'sync_inventory',
      siteName: configManager.current?.siteTitle || 'Foundation',
      products
    })
  });
}

/**
 * Infers the canonical Workspace slot when legacy callers omit options.slot.
 */
function inferUploadSlot(file, options = {}) {
  if (options.slot) return options.slot;
  if (file.uploadSlot) return file.uploadSlot;
  if (file.isH5P === true) return 'course_h5p';
  if (file.isCorporateBinder === true || file.isPrivateDoc === true || /Worksheet|Articles|EIN/i.test(file.name || '')) {
    return 'corporate_binder';
  }
  if ((file.name || '').toLowerCase().includes('favicon') || file.type === 'image/x-icon') {
    return 'site_favicon';
  }
  if ((file.type || '').startsWith('audio/')) return 'podcast_episode';
  if ((file.type || '').startsWith('video/')) return 'video_media';
  return 'cms_media';
}

/**
 * Convert Google Drive share links into streamable/proxy URLs.
 */
export function convertDriveShareLink(url) {
  if (!url || typeof url !== 'string') return url;
  const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `/api/media?id=${encodeURIComponent(match[1])}`;
  }
  return url;
}

/**
 * Syncs corporate binder document metadata & secure link to vault_credentials.
 */
export async function pushToLastPass(metadata) {
  const record = {
    id: `lp_binder_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    serviceName: `Corporate Binder: ${metadata.name}`,
    loginUrl: metadata.src,
    username: 'Admin (Corporate Note)',
    encryptedPassKey: `Secure Attachment Link: ${metadata.src}\nRelative Path: ${metadata.localPath}\nUploaded At: ${metadata.uploadedAt}`,
    assignedEditorId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  try {
    await contentDB.saveVaultCredential(record);
  } catch (err) {
    console.warn('[Corporate Binder Vault]: Failed to save metadata record:', err.message);
  }
}

/**
 * Uploads a large file directly to Google Drive via a server-minted Resumable Upload Session URL
 * with live progress tracking (supports files >20 MB up to 2 GB).
 */
async function uploadLargeFileResumable(file, { slot, title, contentId, courseId, lessonId, onProgress }) {
  const siteName = configManager.current?.siteTitle || 'Foundation';
  const initData = await authorizedJsonFetch('/api/drive-upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'resumable_init',
      slot,
      siteName,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size || 0,
      courseId,
      lessonId
    })
  });

  // Stream bytes directly from browser to Google's resumable upload URI (no credentials needed)
  const driveResult = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', initData.uploadSessionUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText || '{}'));
        } catch {
          resolve({});
        }
      } else {
        reject(new Error(`Direct Google Drive upload failed with HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading directly to Google Drive.'));
    xhr.send(file);
  });

  if (!driveResult || !driveResult.id) {
    throw new Error('Google Drive resumable upload did not return a file ID.');
  }

  return authorizedJsonFetch('/api/drive-upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'resumable_finalize',
      driveFileId: driveResult.id,
      slot,
      siteName,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size || 0,
      title: title || file.name,
      contentId,
      courseId,
      lessonId
    })
  });
}

/**
 * Uploads a file via the Zero-Trust Cloudflare Pages Edge Broker into Google Workspace Shared Drive
 * (+ Cloudflare R2 CDN mirror for approved public assets).
 *
 * @param {File} file - Browser File object
 * @param {Object} [options] - { slot, title, contentId, courseId, lessonId, onProgress }
 */
export async function uploadFileToDrive(file, options = {}) {
  if (!file) return null;

  // Tier 1 client-side security scan guardrail
  const scanResult = await scanFileLocally(file);
  if (!scanResult.isClean) {
    const errorMsg = `Upload blocked: Local signature scan detected malicious patterns: ${scanResult.detectedSignatures.join(', ')}`;
    console.warn(`[Security Scanner]: ${errorMsg}`);
    errorHandler.handleError(new Error(errorMsg), 'Security Block');
    return null;
  }

  const slot = inferUploadSlot(file, options);
  const title = options.title || file.name;
  const contentId = options.contentId || '';
  const courseId = options.courseId || file.courseId || '';
  const lessonId = options.lessonId || file.lessonId || '';
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;

  try {
    let result;
    if ((file.size || 0) > RESUMABLE_THRESHOLD_BYTES) {
      result = await uploadLargeFileResumable(file, {
        slot,
        title,
        contentId,
        courseId,
        lessonId,
        onProgress
      });
    } else {
      if (onProgress) onProgress(15);
      const token = await getAuthBearerToken();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('slot', slot);
      formData.append('siteName', configManager.current?.siteTitle || 'Foundation');
      if (title) formData.append('title', title);
      if (contentId) formData.append('contentId', contentId);
      if (courseId) formData.append('courseId', courseId);
      if (lessonId) formData.append('lessonId', lessonId);

      const res = await fetch('/api/drive-upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Upload failed (HTTP ${res.status})`);
      }
      if (onProgress) onProgress(100);
      result = data;
    }

    if (slot === 'corporate_binder' && result?.id) {
      await pushToLastPass({
        name: file.name,
        src: result.driveWebViewLink || result.src,
        localPath: result.folderPath || result.localPath,
        uploadedAt: result.uploadedAt
      });
    }

    return result;
  } catch (err) {
    errorHandler.handleError(new Error(`Drive Upload Failed: ${err.message}`));
    return null;
  }
}

// Legacy stub exports (credentials are strictly Cloudflare Pages Encrypted Secrets; never stored in Drive JSON)
export async function writeTempCredentialsVault() {
  console.warn('[Drive Engine]: Temp credentials vault in Drive is disabled under Zero-Secret Law.');
  return false;
}
export async function readTempCredentialsVault() { return null; }
export async function deleteTempCredentialsVault() { return false; }
