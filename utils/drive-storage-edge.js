// utils/drive-storage-edge.js
// Unified Google Workspace Shared Drive + Cloudflare R2 Hybrid Storage Engine
// Enforces clean human-readable Workspace directory taxonomy, strict role-based folder isolation,
// fast cached folder resolution, resumable uploads for large media, and private-by-default Drive files.

import { getGoogleDriveAccessToken, getFirestoreAdminHeaders } from './firebase-admin-edge.js';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

// Edge in-memory folder cache (avoids repeated sequential Google Drive folder searches)
const folderIdCache = new Map();

export function __resetDriveFolderCacheForTests() {
  folderIdCache.clear();
}

export const BLOCKED_EXTENSIONS = new Set([
  'exe', 'dll', 'bat', 'cmd', 'sh', 'bash', 'ps1', 'vbs', 'msi', 'com', 'scr',
  'php', 'phtml', 'jsp', 'asp', 'aspx', 'cgi', 'pl', 'py', 'rb', 'jar',
  'html', 'htm', 'xhtml', 'js', 'mjs', 'cjs', 'svgz'
]);

export const PRIVATE_KEY_PREFIXES = [
  '07_Corporate_Binder/',
  '06_Operations_&_Logs/',
  '02_Products_&_Inventory/Digital_Downloads/',
  '02_Products_&_Inventory/Master_Inventory_Ledger.csv'
];

/**
 * Canonical Workspace Directory & Security Policy Matrix.
 * - `allowedRoles`: who may upload to this slot.
 * - `editorDraftSegments`: where Editor uploads are quarantined until Owner/Admin approves.
 * - `isPrivate`: NEVER mirrored to public R2 and NEVER served publicly via /api/media.
 * - `allowedMimePrefixes`: MIME allowlist enforced server-side.
 * - `maxBytes`: per-slot size cap.
 */
export const DRIVE_SLOT_POLICIES = {
  site_logo: {
    label: 'Site Logo',
    allowedRoles: ['admin'],
    isPrivate: false,
    segments: () => ['01_Branding_&_Site_Assets'],
    allowedMimePrefixes: ['image/'],
    maxBytes: 15 * 1024 * 1024
  },
  site_favicon: {
    label: 'Site Favicon',
    allowedRoles: ['admin'],
    isPrivate: false,
    segments: () => ['01_Branding_&_Site_Assets'],
    allowedMimePrefixes: ['image/'],
    maxBytes: 5 * 1024 * 1024
  },
  site_branding: {
    label: 'Site Branding Asset',
    allowedRoles: ['admin'],
    isPrivate: false,
    segments: () => ['01_Branding_&_Site_Assets'],
    allowedMimePrefixes: ['image/', 'video/'],
    maxBytes: 100 * 1024 * 1024
  },
  product_image: {
    label: 'Product Image',
    allowedRoles: ['admin'],
    isPrivate: false,
    segments: () => ['02_Products_&_Inventory', 'Product_Images'],
    allowedMimePrefixes: ['image/'],
    maxBytes: 25 * 1024 * 1024
  },
  product_digital: {
    label: 'Digital Product Deliverable (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: () => ['02_Products_&_Inventory', 'Digital_Downloads'],
    allowedMimePrefixes: ['application/pdf', 'application/zip', 'application/x-zip-compressed', 'audio/', 'video/', 'image/', 'application/epub+zip', 'text/plain', 'text/csv', 'application/octet-stream'],
    maxBytes: 2 * 1024 * 1024 * 1024
  },
  inventory_ledger: {
    label: 'Master Inventory Ledger (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: () => ['02_Products_&_Inventory'],
    allowedMimePrefixes: ['text/csv', 'application/json', 'text/plain'],
    maxBytes: 25 * 1024 * 1024
  },
  podcast_episode: {
    label: 'Podcast Episode Audio',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: (year) => ['03_Podcasts', 'Episodes', year],
    editorDraftSegments: (year) => ['03_Podcasts', 'Pending_Review', year],
    allowedMimePrefixes: ['audio/', 'video/mp4', 'video/webm'],
    maxBytes: 1024 * 1024 * 1024
  },
  podcast_artwork: {
    label: 'Podcast Artwork',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: () => ['03_Podcasts', 'Artwork'],
    editorDraftSegments: () => ['03_Podcasts', 'Pending_Review', 'Artwork'],
    allowedMimePrefixes: ['image/'],
    maxBytes: 15 * 1024 * 1024
  },
  radio_show: {
    label: 'Radio Show Audio',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: (year) => ['04_Radio_Shows', 'Shows', year],
    editorDraftSegments: (year) => ['04_Radio_Shows', 'Pending_Review', year],
    allowedMimePrefixes: ['audio/'],
    maxBytes: 1024 * 1024 * 1024
  },
  radio_jingle: {
    label: 'Radio Jingle / Stinger',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: () => ['04_Radio_Shows', 'Jingles_&_Stingers'],
    editorDraftSegments: () => ['04_Radio_Shows', 'Pending_Review'],
    allowedMimePrefixes: ['audio/'],
    maxBytes: 100 * 1024 * 1024
  },
  radio_artwork: {
    label: 'Radio Show Artwork',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: () => ['04_Radio_Shows', 'Artwork'],
    editorDraftSegments: () => ['04_Radio_Shows', 'Pending_Review', 'Artwork'],
    allowedMimePrefixes: ['image/'],
    maxBytes: 15 * 1024 * 1024
  },
  cms_media: {
    label: 'Blog & Page Media',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: (year) => ['05_Content_&_Media', 'Blog_&_Pages', year],
    editorDraftSegments: (year) => ['05_Content_&_Media', 'Pending_Review', year],
    allowedMimePrefixes: ['image/', 'audio/', 'video/', 'application/pdf'],
    maxBytes: 500 * 1024 * 1024
  },
  video_media: {
    label: 'Video Portal Media',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: (year) => ['05_Content_&_Media', 'Videos', year],
    editorDraftSegments: (year) => ['05_Content_&_Media', 'Pending_Review', year],
    allowedMimePrefixes: ['video/', 'image/'],
    maxBytes: 2 * 1024 * 1024 * 1024
  },
  event_media: {
    label: 'Event Promo Media',
    allowedRoles: ['admin', 'editor'],
    isPrivate: false,
    segments: (year) => ['05_Content_&_Media', 'Events', year],
    editorDraftSegments: (year) => ['05_Content_&_Media', 'Pending_Review', year],
    allowedMimePrefixes: ['image/', 'video/', 'application/pdf'],
    maxBytes: 200 * 1024 * 1024
  },
  course_h5p: {
    label: 'Course / H5P Package',
    allowedRoles: ['admin'],
    isPrivate: false,
    segments: (year, extra) => {
      const courseId = sanitizeFolderSegment(extra?.courseId || 'General_Courses');
      const lessonId = sanitizeFolderSegment(extra?.lessonId || 'Lessons');
      return ['05_Content_&_Media', 'Courses_H5P', courseId, lessonId];
    },
    allowedMimePrefixes: ['application/zip', 'application/x-zip-compressed', 'application/octet-stream', 'application/pdf', 'image/', 'audio/', 'video/'],
    maxBytes: 500 * 1024 * 1024
  },
  ai_generated: {
    label: 'AI Generated Asset',
    allowedRoles: ['admin'],
    isPrivate: false,
    segments: (year) => ['05_Content_&_Media', 'AI_Generated', year],
    allowedMimePrefixes: ['image/', 'audio/', 'video/'],
    maxBytes: 100 * 1024 * 1024
  },
  comms_log: {
    label: 'Communication Log (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: (year, extra) => ['06_Operations_&_Logs', 'Communication_Logs', year, extra?.month || getCurrentMonth()],
    allowedMimePrefixes: ['text/', 'application/json'],
    maxBytes: 25 * 1024 * 1024
  },
  report: {
    label: 'Operations Report (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: (year, extra) => ['06_Operations_&_Logs', 'Reports', year, extra?.month || getCurrentMonth()],
    allowedMimePrefixes: ['text/', 'application/json', 'application/pdf'],
    maxBytes: 50 * 1024 * 1024
  },
  backup: {
    label: 'Site Backup Snapshot (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: () => ['06_Operations_&_Logs', 'Backups'],
    allowedMimePrefixes: ['application/json', 'application/zip', 'text/plain'],
    maxBytes: 200 * 1024 * 1024
  },
  va_files: {
    label: 'VA Operations File (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: () => ['06_Operations_&_Logs', 'VAs'],
    allowedMimePrefixes: ['application/pdf', 'image/', 'text/', 'application/json'],
    maxBytes: 50 * 1024 * 1024
  },
  corporate_binder: {
    label: 'Corporate Binder Legal Doc (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: () => ['07_Corporate_Binder', 'Articles_&_EIN'],
    allowedMimePrefixes: ['application/pdf', 'image/', 'text/markdown', 'text/plain', 'application/json'],
    maxBytes: 50 * 1024 * 1024
  },
  expense_receipt: {
    label: 'Expense Receipt (Private)',
    allowedRoles: ['admin'],
    isPrivate: true,
    segments: (year) => ['07_Corporate_Binder', 'Receipts_&_Expenses', year],
    allowedMimePrefixes: ['application/pdf', 'image/'],
    maxBytes: 25 * 1024 * 1024
  }
};

export const WORKSPACE_BOOTSTRAP_TREE = [
  ['01_Branding_&_Site_Assets'],
  ['02_Products_&_Inventory', 'Product_Images'],
  ['02_Products_&_Inventory', 'Digital_Downloads'],
  ['03_Podcasts', 'Episodes'],
  ['03_Podcasts', 'Artwork'],
  ['03_Podcasts', 'Pending_Review'],
  ['04_Radio_Shows', 'Shows'],
  ['04_Radio_Shows', 'Jingles_&_Stingers'],
  ['04_Radio_Shows', 'Artwork'],
  ['04_Radio_Shows', 'Pending_Review'],
  ['05_Content_&_Media', 'Blog_&_Pages'],
  ['05_Content_&_Media', 'Videos'],
  ['05_Content_&_Media', 'Events'],
  ['05_Content_&_Media', 'Courses_H5P'],
  ['05_Content_&_Media', 'AI_Generated'],
  ['05_Content_&_Media', 'Pending_Review'],
  ['06_Operations_&_Logs', 'Communication_Logs'],
  ['06_Operations_&_Logs', 'Reports'],
  ['06_Operations_&_Logs', 'Backups'],
  ['06_Operations_&_Logs', 'VAs'],
  ['07_Corporate_Binder', 'Articles_&_EIN'],
  ['07_Corporate_Binder', 'Receipts_&_Expenses']
];

function getCurrentYear() {
  return String(new Date().getFullYear());
}

function getCurrentMonth() {
  return String(new Date().getMonth() + 1).padStart(2, '0');
}

export function sanitizeFolderSegment(name, fallback = 'General') {
  const cleaned = String(name || '')
    .replace(/[/\\<>:"|?*\x00-\x1f]/g, '_')
    .replace(/\.\./g, '')
    .trim()
    .slice(0, 80);
  return cleaned || fallback;
}

export function sanitizeUploadFilename(rawName, fallback = 'upload.bin') {
  const basename = String(rawName || '').split(/[\\/]/).pop() || '';
  const cleaned = basename
    .replace(/[\r\n\t\x00-\x1f\x7f]/g, '')
    .replace(/["'<>|:*?;]/g, '')
    .replace(/[^a-zA-Z0-9._ -]/g, '_')
    .replace(/\s+/g, '_')
    .trim()
    .slice(0, 140);
  if (!cleaned || cleaned === '.' || cleaned === '..') return fallback;
  return cleaned;
}

/**
 * Validates role authorization, file extension, MIME type, and file size against slot policy.
 */
export function validateUploadPolicy({ slot, role, fileName, mimeType, fileSize = 0, extra = {} }) {
  const policy = DRIVE_SLOT_POLICIES[slot];
  if (!policy) {
    return { ok: false, status: 400, error: `Unknown upload slot "${slot}".` };
  }

  const normalizedRole = String(role || '').toLowerCase();
  if (!policy.allowedRoles.includes(normalizedRole)) {
    return {
      ok: false,
      status: 403,
      error: `Forbidden: Role "${normalizedRole || 'unknown'}" cannot upload to "${policy.label}". Workspace Owner/Admin required.`
    };
  }

  const safeName = sanitizeUploadFilename(fileName);
  const ext = safeName.includes('.') ? safeName.split('.').pop().toLowerCase() : '';
  if (ext && BLOCKED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      status: 400,
      error: `Blocked file extension ".${ext}". Executable and script files are prohibited.`
    };
  }

  const normalizedMime = String(mimeType || 'application/octet-stream').toLowerCase().split(';')[0].trim();
  const mimeAllowed = policy.allowedMimePrefixes.some((prefix) =>
    prefix.endsWith('/') ? normalizedMime.startsWith(prefix) : normalizedMime === prefix
  );
  if (!mimeAllowed) {
    return {
      ok: false,
      status: 400,
      error: `MIME type "${normalizedMime}" is not permitted for slot "${policy.label}".`
    };
  }

  const sizeNum = Number(fileSize) || 0;
  if (sizeNum < 0 || sizeNum > policy.maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `File size exceeds the ${Math.round(policy.maxBytes / (1024 * 1024))} MB limit for "${policy.label}".`
    };
  }

  const isEditorDraft = normalizedRole === 'editor' && typeof policy.editorDraftSegments === 'function';
  const year = getCurrentYear();
  const segments = isEditorDraft ? policy.editorDraftSegments(year, extra) : policy.segments(year, extra);
  const publishedSegments = policy.segments(year, extra);

  return {
    ok: true,
    policy,
    safeName,
    mimeType: normalizedMime,
    isPrivate: policy.isPrivate === true,
    isEditorDraft,
    publishStatus: isEditorDraft ? 'pending_review' : 'published',
    segments,
    publishedSegments
  };
}

function escapeDriveQueryValue(val) {
  return String(val || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function buildSharedDriveQueryParams(sharedDriveId) {
  if (sharedDriveId) {
    return `supportsAllDrives=true&includeItemsFromAllDrives=true&corpora=drive&driveId=${encodeURIComponent(sharedDriveId)}`;
  }
  return 'supportsAllDrives=true&includeItemsFromAllDrives=true';
}

export function getSiteRootFolderName(env = {}, siteNameOverride = '') {
  const company = sanitizeFolderSegment(env.COMPANY_NAME || 'Ascension Avenue Academy', 'Foundation');
  const site = sanitizeFolderSegment(siteNameOverride || env.SITE_NAME || env.SITE_TITLE || 'Foundation', 'Site');
  if (site.toLowerCase().includes(company.toLowerCase())) return site;
  return `${company} - ${site}`;
}

/**
 * Finds or creates a folder inside a Shared Drive (or Drive root) with in-memory edge caching.
 */
export async function getOrCreateDriveFolder(token, parentId, folderName, sharedDriveId = '') {
  const cleanName = sanitizeFolderSegment(folderName);
  const cacheKey = `${sharedDriveId || 'mydrive'}:${parentId}:${cleanName}`;
  if (folderIdCache.has(cacheKey)) {
    return folderIdCache.get(cacheKey);
  }

  const q = `name='${escapeDriveQueryValue(cleanName)}' and '${escapeDriveQueryValue(parentId)}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)&pageSize=1&${buildSharedDriveQueryParams(sharedDriveId)}`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!searchRes.ok) {
    const errText = await searchRes.text().catch(() => '');
    throw new Error(`Drive folder search failed (HTTP ${searchRes.status}): ${errText.slice(0, 200)}`);
  }
  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    const existing = searchData.files[0];
    folderIdCache.set(cacheKey, existing.id);
    return existing.id;
  }

  const createRes = await fetch(`${DRIVE_API_BASE}/files?supportsAllDrives=true&fields=id,name,webViewLink`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: cleanName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId]
    })
  });
  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`Drive folder creation failed for "${cleanName}" (HTTP ${createRes.status}): ${errText.slice(0, 200)}`);
  }
  const created = await createRes.json();
  folderIdCache.set(cacheKey, created.id);
  return created.id;
}

/**
 * Resolves the root folder ID for the site inside the configured Google Workspace Shared Drive
 * (or GOOGLE_DRIVE_ROOT_FOLDER_ID if explicitly pinned).
 */
export async function resolveSiteRootFolder(token, env = {}, siteNameOverride = '') {
  const sharedDriveId = (env.GOOGLE_SHARED_DRIVE_ID || '').trim();
  const pinnedRootId = (env.GOOGLE_DRIVE_ROOT_FOLDER_ID || '').trim();

  if (pinnedRootId) {
    return { rootFolderId: pinnedRootId, sharedDriveId };
  }

  const rootParent = sharedDriveId || 'root';
  const rootName = getSiteRootFolderName(env, siteNameOverride);
  const rootFolderId = await getOrCreateDriveFolder(token, rootParent, rootName, sharedDriveId);
  return { rootFolderId, sharedDriveId, rootName };
}

/**
 * Resolves a nested path of folder segments (cached in memory across requests on the same edge isolate).
 */
export async function resolveDrivePath(token, env = {}, segments = [], siteNameOverride = '') {
  const { rootFolderId, sharedDriveId } = await resolveSiteRootFolder(token, env, siteNameOverride);
  let currentId = rootFolderId;
  for (const seg of segments) {
    currentId = await getOrCreateDriveFolder(token, currentId, seg, sharedDriveId);
  }
  return { folderId: currentId, rootFolderId, sharedDriveId };
}

/**
 * Bootstraps the complete numbered Workspace folder tree in a single fast pass.
 * Pre-fetches existing Shared Drive folders in 1 API call to stay well within Cloudflare's 50-subrequest limit.
 */
export async function bootstrapWorkspaceFolders(env = {}, siteNameOverride = '') {
  const token = await getGoogleDriveAccessToken(env);
  if (!token) {
    throw new Error('Google Drive Service Account token unavailable. Configure FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON.');
  }

  const { rootFolderId, sharedDriveId, rootName } = await resolveSiteRootFolder(token, env, siteNameOverride);

  // Single bulk list of existing folders inside the Shared Drive (1 subrequest instead of ~30 search calls!)
  try {
    const bulkQ = `mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const bulkUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(bulkQ)}&fields=files(id,name,parents)&pageSize=200&${buildSharedDriveQueryParams(sharedDriveId)}`;
    const bulkRes = await fetch(bulkUrl, { headers: { Authorization: `Bearer ${token}` } });
    if (bulkRes.ok) {
      const bulkData = await bulkRes.json();
      for (const f of bulkData.files || []) {
        const parent = Array.isArray(f.parents) && f.parents[0] ? f.parents[0] : '';
        if (parent && f.name && f.id) {
          folderIdCache.set(`${sharedDriveId || 'mydrive'}:${parent}:${sanitizeFolderSegment(f.name)}`, f.id);
        }
      }
    }
  } catch {
    // Fall back to individual checks if bulk list fails
  }

  const createdPaths = [];
  for (const segs of WORKSPACE_BOOTSTRAP_TREE) {
    let cur = rootFolderId;
    for (const seg of segs) {
      const cleanName = sanitizeFolderSegment(seg);
      const cacheKey = `${sharedDriveId || 'mydrive'}:${cur}:${cleanName}`;
      if (folderIdCache.has(cacheKey)) {
        cur = folderIdCache.get(cacheKey);
      } else {
        const createRes = await fetch(`${DRIVE_API_BASE}/files?supportsAllDrives=true&fields=id,name`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: cleanName,
            mimeType: 'application/vnd.google-apps.folder',
            parents: [cur]
          })
        });
        if (!createRes.ok) {
          const errText = await createRes.text().catch(() => '');
          throw new Error(`Drive folder creation failed for "${cleanName}" (HTTP ${createRes.status}): ${errText.slice(0, 200)}`);
        }
        const created = await createRes.json();
        folderIdCache.set(cacheKey, created.id);
        cur = created.id;
      }
    }
    createdPaths.push({ path: segs.join('/'), folderId: cur });
  }

  return {
    rootFolderId,
    rootName: rootName || getSiteRootFolderName(env, siteNameOverride),
    sharedDriveId: sharedDriveId || null,
    rootWebViewLink: `https://drive.google.com/drive/folders/${rootFolderId}`,
    folders: createdPaths
  };
}

/**
 * Uploads file bytes directly to Google Workspace Drive (kept PRIVATE — never sets 'anyone' reader permission).
 */
export async function uploadBytesToDrive(token, { folderId, fileName, mimeType, bytes, description = '', overwriteExisting = false, sharedDriveId = '' }) {
  // Optionally update existing file in-place (used for Master_Inventory_Ledger.csv)
  if (overwriteExisting) {
    const q = `name='${escapeDriveQueryValue(fileName)}' and '${escapeDriveQueryValue(folderId)}' in parents and trashed=false`;
    const findRes = await fetch(
      `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,webViewLink)&pageSize=1&${buildSharedDriveQueryParams(sharedDriveId)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (findRes.ok) {
      const findData = await findRes.json();
      if (findData.files && findData.files.length > 0) {
        const existingId = findData.files[0].id;
        const patchRes = await fetch(
          `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(existingId)}?uploadType=media&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': mimeType
            },
            body: bytes
          }
        );
        if (!patchRes.ok) {
          const errText = await patchRes.text().catch(() => '');
          throw new Error(`Drive in-place update failed (HTTP ${patchRes.status}): ${errText.slice(0, 200)}`);
        }
        return await patchRes.json();
      }
    }
  }

  const metadata = {
    name: fileName,
    mimeType,
    parents: [folderId],
    description
  };

  const formData = new FormData();
  formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  formData.append('file', new Blob([bytes], { type: mimeType }));

  const uploadRes = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    }
  );
  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw new Error(`Google Drive upload failed (HTTP ${uploadRes.status}): ${errText.slice(0, 200)}`);
  }
  return await uploadRes.json();
}

/**
 * Initiates a Google Drive Resumable Upload Session for large files (Podcasts / Radio Shows / Videos).
 * Returns a single-file, short-lived session URI so the browser can stream bytes directly to Google
 * without exposing any Service Account credentials or hitting Cloudflare Worker body limits.
 */
export async function initDriveResumableSession(token, { folderId, fileName, mimeType, fileSize, origin = '', description = '' }) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': mimeType
  };
  if (fileSize > 0) {
    headers['X-Upload-Content-Length'] = String(fileSize);
  }
  if (origin) {
    headers['Origin'] = origin;
  }

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: fileName,
        mimeType,
        parents: [folderId],
        description
      })
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to initiate Google Drive resumable upload (HTTP ${res.status}): ${errText.slice(0, 200)}`);
  }

  const sessionUrl = res.headers.get('Location');
  if (!sessionUrl) {
    throw new Error('Google Drive did not return a resumable upload Location header.');
  }
  return sessionUrl;
}

/**
 * Moves a Google Drive file from one parent folder to another (used when Owner approves an Editor draft).
 */
export async function moveDriveFile(token, fileId, addParentId, removeParentId = '') {
  let previousParents = removeParentId;
  if (!previousParents) {
    const metaRes = await fetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=parents&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (metaRes.ok) {
      const meta = await metaRes.json();
      previousParents = (meta.parents || []).join(',');
    }
  }

  const params = new URLSearchParams({
    addParents: addParentId,
    supportsAllDrives: 'true',
    fields: 'id,name,parents,webViewLink'
  });
  if (previousParents) {
    params.set('removeParents', previousParents);
  }

  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?${params.toString()}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({})
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Drive move failed (HTTP ${res.status}): ${errText.slice(0, 200)}`);
  }
  return await res.json();
}

/**
 * Moves a rejected file to Drive Trash (reversible by Workspace Owner).
 */
export async function trashDriveFile(token, fileId) {
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ trashed: true })
  });
  return res.ok;
}

/**
 * Builds the canonical R2 object key and public playback URL for approved, non-private media.
 */
export function buildR2ObjectKey(segments, fileId, safeName) {
  const cleanSegs = segments.map((s) => sanitizeFolderSegment(s));
  return `${cleanSegs.join('/')}/${fileId}_${safeName}`;
}

export function buildPublicMediaUrl({ env = {}, r2Key = '', driveFileId = '', isPrivate = false }) {
  if (isPrivate) {
    return `https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/view`;
  }
  if (r2Key) {
    const customCdn = (env.R2_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
    if (customCdn) {
      return `${customCdn}/${r2Key.split('/').map(encodeURIComponent).join('/')}`;
    }
    return `/api/media?r2=${encodeURIComponent(r2Key)}`;
  }
  return `/api/media?id=${encodeURIComponent(driveFileId)}`;
}

/**
 * Mirrors an approved public asset into Cloudflare R2 (env.MEDIA_BUCKET) for instant edge streaming.
 */
export async function mirrorBytesToR2(env, { r2Key, bytes, mimeType, driveFileId, slot }) {
  if (!env?.MEDIA_BUCKET || typeof env.MEDIA_BUCKET.put !== 'function') {
    return false;
  }
  await env.MEDIA_BUCKET.put(r2Key, bytes, {
    httpMetadata: {
      contentType: mimeType,
      cacheControl: 'public, max-age=31536000, immutable'
    },
    customMetadata: {
      driveFileId: String(driveFileId || ''),
      slot: String(slot || '')
    }
  });
  return true;
}

/**
 * Streams an approved file from Google Drive into Cloudflare R2 when the Owner approves an Editor draft.
 */
export async function mirrorDriveFileToR2(token, env, { driveFileId, r2Key, mimeType, slot }) {
  if (!env?.MEDIA_BUCKET || typeof env.MEDIA_BUCKET.put !== 'function') {
    return false;
  }
  const driveRes = await fetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}?alt=media&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!driveRes.ok || !driveRes.body) {
    return false;
  }
  const contentType = mimeType || driveRes.headers.get('content-type') || 'application/octet-stream';
  const buf = await driveRes.arrayBuffer();
  return mirrorBytesToR2(env, { r2Key, bytes: buf, mimeType: contentType, driveFileId, slot });
}

/* -------------------------------------------------------------------------- */
/*                  FIRESTORE MEDIA ASSET & AUDIT LEDGER                      */
/* -------------------------------------------------------------------------- */

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  return { stringValue: String(val) };
}

export function fromFirestoreDoc(doc) {
  if (!doc || !doc.fields) return null;
  const out = {};
  for (const [k, v] of Object.entries(doc.fields)) {
    if ('stringValue' in v) out[k] = v.stringValue;
    else if ('booleanValue' in v) out[k] = v.booleanValue;
    else if ('integerValue' in v) out[k] = Number(v.integerValue);
    else if ('doubleValue' in v) out[k] = Number(v.doubleValue);
    else if ('arrayValue' in v) out[k] = (v.arrayValue?.values || []).map((item) => item.stringValue ?? item.integerValue ?? '');
    else out[k] = null;
  }
  return out;
}

export async function saveMediaAssetRecord(env, record) {
  if (!env?.FIREBASE_PROJECT_ID || !env?.FIREBASE_API_KEY || !record?.id) return false;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/media_assets/${encodeURIComponent(record.id)}?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`;
  const headers = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
  const fields = {};
  for (const [k, v] of Object.entries(record)) {
    fields[k] = toFirestoreValue(v);
  }
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fields })
  });
  return res.ok;
}

export async function getMediaAssetRecord(env, fileId) {
  if (!env?.FIREBASE_PROJECT_ID || !env?.FIREBASE_API_KEY || !fileId) return null;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/media_assets/${encodeURIComponent(fileId)}?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`;
  const headers = await getFirestoreAdminHeaders(env);
  const res = await fetch(url, Object.keys(headers).length ? { headers } : undefined);
  if (!res.ok) return null;
  return fromFirestoreDoc(await res.json());
}

export async function listPendingMediaAssets(env) {
  if (!env?.FIREBASE_PROJECT_ID || !env?.FIREBASE_API_KEY) return [];
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/media_assets?pageSize=200&key=${encodeURIComponent(env.FIREBASE_API_KEY)}`;
  const headers = await getFirestoreAdminHeaders(env);
  const res = await fetch(url, Object.keys(headers).length ? { headers } : undefined);
  if (!res.ok) return [];
  const data = await res.json();
  const docs = (data.documents || []).map(fromFirestoreDoc).filter(Boolean);
  return docs
    .filter((d) => d.status === 'pending_review')
    .sort((a, b) => String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')));
}

export async function recordUploadAuditLog(env, logEntry) {
  if (!env?.FIREBASE_PROJECT_ID || !env?.FIREBASE_API_KEY) return false;
  const logId = `upl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}/databases/(default)/documents/upload_audit_logs/${encodeURIComponent(logId)}?key=${encodeURIComponent(env.FIREBASE_API_KEY)}`;
  const headers = await getFirestoreAdminHeaders(env, { 'Content-Type': 'application/json' });
  const fields = {};
  for (const [k, v] of Object.entries({ id: logId, ...logEntry })) {
    fields[k] = toFirestoreValue(v);
  }
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fields })
  }).catch(() => ({ ok: false }));
  return !!res.ok;
}

/**
 * Generates an RFC-4180 CSV inventory ledger from a list of product records.
 */
export function buildInventoryLedgerCsv(products = []) {
  const escapeCsv = (v) => {
    const str = String(v ?? '');
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'SKU',
    'Product ID',
    'Title',
    'Category',
    'Price',
    'Currency',
    'Track Inventory',
    'Stock Quantity',
    'Low Stock Threshold',
    'Stock Status',
    'Stripe Product ID',
    'Stripe Price ID',
    'Digital File ID',
    'Image URL',
    'Updated At'
  ];

  const rows = products.map((p) => {
    const inv = p.inventory || {};
    const qty = Number(inv.stockQuantity ?? 0);
    const threshold = Number(inv.lowStockThreshold ?? 5);
    const tracked = inv.trackInventory === true;
    const stockStatus = !tracked
      ? 'Unlimited'
      : qty <= 0
        ? 'Out of Stock'
        : qty <= threshold
          ? 'Low Stock'
          : 'In Stock';
    const basePrice = p.pricing?.basePrice != null ? (Number(p.pricing.basePrice) / 100).toFixed(2) : '0.00';

    return [
      p.sku || p.id || '',
      p.id || '',
      p.title || '',
      p.category || '',
      basePrice,
      p.pricing?.currency || 'USD',
      tracked ? 'Yes' : 'No',
      tracked ? qty : 'Unlimited',
      tracked ? threshold : '',
      stockStatus,
      p.stripe?.productId || '',
      p.stripe?.priceId || '',
      p.digitalDeliverable?.driveFileId || p.digitalFileId || '',
      p.image || '',
      p.updatedAt || new Date().toISOString()
    ].map(escapeCsv).join(',');
  });

  return [headers.join(','), ...rows].join('\r\n');
}
