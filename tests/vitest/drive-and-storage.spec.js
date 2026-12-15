// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  onRequestGet as driveGet,
  onRequestPost as drivePost,
  onRequestPatch as drivePatch
} from '../../functions/api/drive-upload.js';
import {
  onRequestGet as mediaGet,
  onRequestHead as mediaHead
} from '../../functions/api/media.js';
import {
  validateUploadPolicy,
  buildInventoryLedgerCsv,
  __resetDriveFolderCacheForTests
} from '../../utils/drive-storage-edge.js';
import { __resetServiceAccountTokenCacheForTests } from '../../utils/firebase-admin-edge.js';

function createMockR2Bucket() {
  const store = new Map();
  return {
    store,
    put: vi.fn(async (key, bytes, opts = {}) => {
      const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      store.set(key, {
        bytes: buf,
        size: buf.byteLength,
        httpMetadata: opts.httpMetadata || {},
        customMetadata: opts.customMetadata || {},
        httpEtag: `"etag-${key}"`
      });
    }),
    head: vi.fn(async (key) => {
      const item = store.get(key);
      if (!item) return null;
      return {
        size: item.size,
        httpMetadata: item.httpMetadata,
        httpEtag: item.httpEtag
      };
    }),
    get: vi.fn(async (key, opts = {}) => {
      const item = store.get(key);
      if (!item) return null;
      let slice = item.bytes;
      if (opts?.range) {
        slice = item.bytes.slice(opts.range.offset, opts.range.offset + opts.range.length);
      }
      return {
        body: slice,
        size: slice.byteLength,
        httpMetadata: item.httpMetadata,
        httpEtag: item.httpEtag
      };
    })
  };
}

describe('Google Workspace Shared Drive + Cloudflare R2 Hybrid Storage & Zero-Trust RBAC', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    __resetDriveFolderCacheForTests();
    __resetServiceAccountTokenCacheForTests();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('policy matrix blocks Editors from site-changing, commerce, and vault slots while quarantining allowed content slots into Pending_Review', () => {
    const blockedForEditor = [
      ['site_logo', 'logo.png', 'image/png'],
      ['site_favicon', 'favicon.ico', 'image/x-icon'],
      ['product_image', 'shirt.jpg', 'image/jpeg'],
      ['product_digital', 'ebook.pdf', 'application/pdf'],
      ['inventory_ledger', 'Master_Inventory_Ledger.csv', 'text/csv'],
      ['corporate_binder', 'ein.pdf', 'application/pdf'],
      ['expense_receipt', 'receipt.jpg', 'image/jpeg'],
      ['backup', 'snapshot.json', 'application/json']
    ];

    for (const [slot, fileName, mimeType] of blockedForEditor) {
      const res = validateUploadPolicy({ slot, role: 'editor', fileName, mimeType, fileSize: 1024 });
      expect(res.ok).toBe(false);
      expect(res.status).toBe(403);
    }

    // Allowed content slots route Editor uploads strictly to Pending_Review/
    const pod = validateUploadPolicy({
      slot: 'podcast_episode',
      role: 'editor',
      fileName: 'ep01.mp3',
      mimeType: 'audio/mpeg',
      fileSize: 5_000_000
    });
    expect(pod.ok).toBe(true);
    expect(pod.isEditorDraft).toBe(true);
    expect(pod.publishStatus).toBe('pending_review');
    expect(pod.segments[0]).toBe('03_Podcasts');
    expect(pod.segments[1]).toBe('Pending_Review');
    expect(pod.publishedSegments[1]).toBe('Episodes');

    const radio = validateUploadPolicy({
      slot: 'radio_show',
      role: 'editor',
      fileName: 'late-night-mix.mp3',
      mimeType: 'audio/mpeg',
      fileSize: 10_000_000
    });
    expect(radio.ok).toBe(true);
    expect(radio.segments[0]).toBe('04_Radio_Shows');
    expect(radio.segments[1]).toBe('Pending_Review');

    // Executable/script extensions are strictly rejected even for Admin
    const evil = validateUploadPolicy({
      slot: 'cms_media',
      role: 'admin',
      fileName: 'payload.html',
      mimeType: 'image/png',
      fileSize: 100
    });
    expect(evil.ok).toBe(false);
    expect(evil.status).toBe(400);
  });

  it('POST /api/drive-upload: Admin upload to podcast_episode archives privately in Shared Drive and mirrors to Cloudflare R2 CDN', async () => {
    const r2 = createMockR2Bucket();
    const driveFolderCreates = [];
    const firestoreWrites = [];

    globalThis.fetch = vi.fn(async (url, init = {}) => {
      const u = String(url);
      if (u.includes('/drive/v3/files?q=')) {
        return new Response(JSON.stringify({ files: [] }), { status: 200 });
      }
      if (u.includes('/drive/v3/files?supportsAllDrives=true')) {
        const body = JSON.parse(init.body);
        driveFolderCreates.push(body.name);
        return new Response(JSON.stringify({ id: `fld_${driveFolderCreates.length}`, name: body.name }), { status: 200 });
      }
      if (u.includes('/upload/drive/v3/files?uploadType=multipart')) {
        return new Response(JSON.stringify({
          id: 'drv_podcast_101',
          name: 'ep101.mp3',
          mimeType: 'audio/mpeg',
          webViewLink: 'https://drive.google.com/file/d/drv_podcast_101/view'
        }), { status: 200 });
      }
      if (u.includes('firestore.googleapis.com')) {
        firestoreWrites.push({ url: u, body: JSON.parse(init.body || '{}') });
        return new Response(JSON.stringify({ name: 'ok' }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    });

    const fd = new FormData();
    fd.append('file', new File([new Uint8Array([1, 2, 3, 4, 5])], 'ep101.mp3', { type: 'audio/mpeg' }));
    fd.append('slot', 'podcast_episode');
    fd.append('title', 'Episode 101');

    const req = new Request('https://foundation-5b8.pages.dev/api/drive-upload', {
      method: 'POST',
      headers: { Authorization: 'Bearer super-secret-admin' },
      body: fd
    });

    const res = await drivePost({
      request: req,
      env: {
        ADMIN_TOKEN: 'super-secret-admin',
        GOOGLE_SERVICE_ACCOUNT_TOKEN: 'mock-drive-token',
        GOOGLE_SHARED_DRIVE_ID: '0ADriveShared123',
        FIREBASE_PROJECT_ID: 'test-foundation-platform',
        FIREBASE_API_KEY: 'AIzaTestKey',
        MEDIA_BUCKET: r2
      }
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.status).toBe('published');
    expect(body.requiresApproval).toBe(false);
    expect(body.r2Mirrored).toBe(true);
    expect(body.src).toContain('/api/media?r2=');
    expect(body.folderPath).toMatch(/^03_Podcasts\/Episodes\/\d{4}\/ep101\.mp3$/);
    // Ensure we NEVER made a Drive /permissions call to open the file to "anyone"
    expect(globalThis.fetch).not.toHaveBeenCalledWith(expect.stringContaining('/permissions'), expect.anything());
    // Ensure R2 received the streaming copy
    expect(r2.put).toHaveBeenCalledTimes(1);
    expect(firestoreWrites.some((w) => w.url.includes('/media_assets/drv_podcast_101'))).toBe(true);
  });

  it('POST /api/drive-upload: Editor upload to radio_show quarantines in Pending_Review and NEVER mirrors to public R2', async () => {
    const r2 = createMockR2Bucket();

    globalThis.fetch = vi.fn(async (url, init = {}) => {
      const u = String(url);
      if (u.includes('/drive/v3/files?q=')) return new Response(JSON.stringify({ files: [] }), { status: 200 });
      if (u.includes('/drive/v3/files?supportsAllDrives=true')) {
        return new Response(JSON.stringify({ id: `fld_${Math.random().toString(36).slice(2, 6)}` }), { status: 200 });
      }
      if (u.includes('/upload/drive/v3/files?uploadType=multipart')) {
        return new Response(JSON.stringify({
          id: 'drv_radio_draft_99',
          name: 'friday_show.mp3',
          webViewLink: 'https://drive.google.com/file/d/drv_radio_draft_99/view'
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const fd = new FormData();
    fd.append('file', new File([new Uint8Array([9, 8, 7])], 'friday_show.mp3', { type: 'audio/mpeg' }));
    fd.append('slot', 'radio_show');

    const req = new Request('http://localhost:8788/api/drive-upload', {
      method: 'POST',
      headers: { Authorization: 'Bearer mock_editor_token' },
      body: fd
    });

    const res = await drivePost({
      request: req,
      env: {
        ENVIRONMENT: 'development',
        GOOGLE_SERVICE_ACCOUNT_TOKEN: 'mock-drive-token',
        GOOGLE_SHARED_DRIVE_ID: '0ADriveShared123',
        MEDIA_BUCKET: r2
      }
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('pending_review');
    expect(body.requiresApproval).toBe(true);
    expect(body.r2Mirrored).toBe(false);
    expect(body.src).toBe(''); // No public URL until Owner approves!
    expect(body.folderPath).toMatch(/^04_Radio_Shows\/Pending_Review\/\d{4}\/friday_show\.mp3$/);
    expect(r2.put).not.toHaveBeenCalled();
  });

  it('Blocks Editors from site_logo upload, bootstrap_folders, sync_inventory, and PATCH approve/reject', async () => {
    const devEnv = {
      ENVIRONMENT: 'development',
      GOOGLE_SERVICE_ACCOUNT_TOKEN: 'mock-drive-token'
    };

    // 1. Editor trying to upload site_logo -> 403
    const fd = new FormData();
    fd.append('file', new File([new Uint8Array([1, 2])], 'logo.png', { type: 'image/png' }));
    fd.append('slot', 'site_logo');
    const logoRes = await drivePost({
      request: new Request('http://localhost:8788/api/drive-upload', {
        method: 'POST',
        headers: { Authorization: 'Bearer mock_editor_token' },
        body: fd
      }),
      env: devEnv
    });
    expect(logoRes.status).toBe(403);

    // 2. Editor trying to bootstrap folders -> 403
    const bootRes = await driveGet({
      request: new Request('http://localhost:8788/api/drive-upload?action=bootstrap_folders', {
        method: 'GET',
        headers: { Authorization: 'Bearer mock_editor_token' }
      }),
      env: devEnv
    });
    expect(bootRes.status).toBe(403);

    // 3. Editor trying to sync inventory -> 403
    const invRes = await drivePost({
      request: new Request('http://localhost:8788/api/drive-upload', {
        method: 'POST',
        headers: { Authorization: 'Bearer mock_editor_token', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync_inventory', products: [] })
      }),
      env: devEnv
    });
    expect(invRes.status).toBe(403);

    // 4. Editor trying to approve their own upload -> 403
    const patchRes = await drivePatch({
      request: new Request('http://localhost:8788/api/drive-upload', {
        method: 'PATCH',
        headers: { Authorization: 'Bearer mock_editor_token', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve', driveFileId: 'drv_radio_draft_99' })
      }),
      env: devEnv
    });
    expect(patchRes.status).toBe(403);
  });

  it('Private slots (corporate_binder & product_digital) NEVER mirror to R2 and return private Drive links', async () => {
    const r2 = createMockR2Bucket();
    globalThis.fetch = vi.fn(async (url) => {
      const u = String(url);
      if (u.includes('/drive/v3/files?q=')) return new Response(JSON.stringify({ files: [{ id: 'fld_priv' }] }), { status: 200 });
      if (u.includes('/upload/drive/v3/files?uploadType=multipart')) {
        return new Response(JSON.stringify({
          id: 'drv_digital_ebook_7',
          name: 'course_bundle.zip',
          webViewLink: 'https://drive.google.com/file/d/drv_digital_ebook_7/view'
        }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    });

    const fd = new FormData();
    fd.append('file', new File([new Uint8Array([80, 75, 3, 4])], 'course_bundle.zip', { type: 'application/zip' }));
    fd.append('slot', 'product_digital');

    const res = await drivePost({
      request: new Request('https://foundation-5b8.pages.dev/api/drive-upload', {
        method: 'POST',
        headers: { Authorization: 'Bearer admin-secret' },
        body: fd
      }),
      env: {
        ADMIN_TOKEN: 'admin-secret',
        GOOGLE_SERVICE_ACCOUNT_TOKEN: 'mock-drive-token',
        MEDIA_BUCKET: r2
      }
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.isPrivate).toBe(true);
    expect(body.r2Mirrored).toBe(false);
    expect(body.folderPath).toBe('02_Products_&_Inventory/Digital_Downloads/course_bundle.zip');
    expect(r2.put).not.toHaveBeenCalled();
  });

  it('GET /api/media serves 206 Partial Content Range requests from R2 and fails closed on private paths & pending drafts', async () => {
    const r2 = createMockR2Bucket();
    await r2.put('03_Podcasts/Episodes/2026/drv123_ep1.mp3', new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), {
      httpMetadata: { contentType: 'audio/mpeg' }
    });

    // 1. Valid R2 Range request -> 206 Partial Content
    const rangeRes = await mediaGet({
      request: new Request('https://foundation-5b8.pages.dev/api/media?r2=03_Podcasts/Episodes/2026/drv123_ep1.mp3', {
        headers: { Range: 'bytes=2-5' }
      }),
      env: { MEDIA_BUCKET: r2 }
    });
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get('Content-Range')).toBe('bytes 2-5/10');
    expect(rangeRes.headers.get('Accept-Ranges')).toBe('bytes');
    const chunk = new Uint8Array(await rangeRes.arrayBuffer());
    expect(Array.from(chunk)).toEqual([2, 3, 4, 5]);

    // 2. HEAD request works cleanly
    const headRes = await mediaHead({
      request: new Request('https://foundation-5b8.pages.dev/api/media?r2=03_Podcasts/Episodes/2026/drv123_ep1.mp3'),
      env: { MEDIA_BUCKET: r2 }
    });
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('Content-Length')).toBe('10');

    // 3. Path traversal & private R2 keys are blocked (403)
    const privRes = await mediaGet({
      request: new Request('https://foundation-5b8.pages.dev/api/media?r2=07_Corporate_Binder/Articles_&_EIN/ein.pdf'),
      env: { MEDIA_BUCKET: r2 }
    });
    expect(privRes.status).toBe(403);

    const draftKeyRes = await mediaGet({
      request: new Request('https://foundation-5b8.pages.dev/api/media?r2=03_Podcasts/Pending_Review/2026/draft.mp3'),
      env: { MEDIA_BUCKET: r2 }
    });
    expect(draftKeyRes.status).toBe(403);

    // 4. Drive proxy rejects unapproved pending_review record (403)
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
      fields: {
        id: { stringValue: 'drv_pending_1' },
        status: { stringValue: 'pending_review' },
        isPrivate: { booleanValue: false }
      }
    }), { status: 200 }));

    const draftIdRes = await mediaGet({
      request: new Request('https://foundation-5b8.pages.dev/api/media?id=drv_pending_1'),
      env: { FIREBASE_PROJECT_ID: 'proj', FIREBASE_API_KEY: 'key', GOOGLE_SERVICE_ACCOUNT_TOKEN: 'tok' }
    });
    expect(draftIdRes.status).toBe(403);
  });

  it('buildInventoryLedgerCsv escapes RFC-4180 fields accurately and tracks stock status', () => {
    const csv = buildInventoryLedgerCsv([
      {
        id: 'prod_1',
        sku: 'TEE-BLK-L',
        title: 'Foundation "Pro" Tee, Black',
        category: 'Apparel',
        pricing: { basePrice: 3500, currency: 'USD' },
        inventory: { trackInventory: true, stockQuantity: 3, lowStockThreshold: 5 },
        stripe: { productId: 'prod_stripe_1', priceId: 'price_stripe_1' }
      },
      {
        id: 'prod_2',
        title: 'Digital Audio Pack',
        category: 'Digital',
        pricing: { basePrice: 1999, currency: 'USD' },
        inventory: { trackInventory: false },
        digitalDeliverable: { driveFileId: 'drv_zip_42' }
      }
    ]);

    expect(csv).toContain('SKU,Product ID,Title,Category,Price,Currency');
    expect(csv).toContain('"Foundation ""Pro"" Tee, Black"');
    expect(csv).toContain('35.00,USD,Yes,3,5,Low Stock');
    expect(csv).toContain('19.99,USD,No,Unlimited,,Unlimited,,,drv_zip_42');
  });

  it('PATCH /api/drive-upload: Workspace Owner approval moves Editor draft from Pending_Review to live folder and mirrors to R2', async () => {
    const r2 = createMockR2Bucket();
    let movedAddParents = '';

    globalThis.fetch = vi.fn(async (url, init = {}) => {
      const u = String(url);
      // 1. Firestore GET media_assets/drv_radio_draft_99
      if (u.includes('/documents/media_assets/drv_radio_draft_99') && (!init.method || init.method === 'GET')) {
        return new Response(JSON.stringify({
          fields: {
            id: { stringValue: 'drv_radio_draft_99' },
            fileName: { stringValue: 'friday_show.mp3' },
            mimeType: { stringValue: 'audio/mpeg' },
            slot: { stringValue: 'radio_show' },
            status: { stringValue: 'pending_review' },
            isPrivate: { booleanValue: false },
            publishedSegments: { stringValue: '04_Radio_Shows/Shows/2026' }
          }
        }), { status: 200 });
      }
      // 2. Drive folder search
      if (u.includes('/drive/v3/files?q=')) {
        return new Response(JSON.stringify({ files: [{ id: 'fld_live_radio_2026' }] }), { status: 200 });
      }
      // 3. Drive existing parents lookup
      if (u.includes('/drive/v3/files/drv_radio_draft_99?fields=parents')) {
        return new Response(JSON.stringify({ parents: ['fld_pending_review'] }), { status: 200 });
      }
      // 4. Drive move PATCH
      if (u.includes('/drive/v3/files/drv_radio_draft_99?addParents=')) {
        movedAddParents = u;
        return new Response(JSON.stringify({
          id: 'drv_radio_draft_99',
          webViewLink: 'https://drive.google.com/file/d/drv_radio_draft_99/view'
        }), { status: 200 });
      }
      // 5. Drive media fetch for R2 mirror
      if (u.includes('/drive/v3/files/drv_radio_draft_99?alt=media')) {
        return new Response(new Uint8Array([10, 20, 30, 40]), {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg' }
        });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const res = await drivePatch({
      request: new Request('https://foundation-5b8.pages.dev/api/drive-upload', {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer owner-admin-token',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'approve', driveFileId: 'drv_radio_draft_99' })
      }),
      env: {
        ADMIN_TOKEN: 'owner-admin-token',
        GOOGLE_SERVICE_ACCOUNT_TOKEN: 'mock-drive-token',
        FIREBASE_PROJECT_ID: 'test-foundation-platform',
        FIREBASE_API_KEY: 'AIzaTestKey',
        MEDIA_BUCKET: r2
      }
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.status).toBe('published');
    expect(body.r2Mirrored).toBe(true);
    expect(body.folderPath).toBe('04_Radio_Shows/Shows/2026/friday_show.mp3');
    expect(body.src).toContain('/api/media?r2=');
    expect(movedAddParents).toContain('addParents=fld_live_radio_2026');
    expect(movedAddParents).toContain('removeParents=fld_pending_review');
    expect(r2.put).toHaveBeenCalledTimes(1);
  });
});
