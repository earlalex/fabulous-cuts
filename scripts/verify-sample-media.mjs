#!/usr/bin/env node
// scripts/verify-sample-media.mjs
// Portable End-to-End Storage Verification Runner for any Foundation Deployment
// Usage:
//   FOUNDATION_URL="https://your-site.pages.dev" ADMIN_TOKEN="<token>" npm run verify:storage

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const MEDIA_DIR = path.join(ROOT_DIR, 'assets', 'sample-media');
const CATALOG_PATH = path.join(MEDIA_DIR, 'catalog.json');

const BASE_URL = (process.env.FOUNDATION_URL || process.argv[2] || '').trim().replace(/\/+$/, '');
const AUTH_TOKEN = (process.env.ADMIN_TOKEN || process.env.FIREBASE_ID_TOKEN || '').trim();
const SITE_NAME = (process.env.SITE_NAME || 'Foundation').trim();

if (!BASE_URL || !AUTH_TOKEN) {
  console.error('Usage: FOUNDATION_URL="https://your-site.pages.dev" ADMIN_TOKEN="<admin-token-or-firebase-jwt>" npm run verify:storage');
  process.exit(1);
}

const headers = { Authorization: `Bearer ${AUTH_TOKEN}` };
const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

async function main() {
  console.log(`\n=== 1. LIVE WORKSPACE + R2 DIAGNOSTIC (${BASE_URL}) ===`);
  const diagRes = await fetch(`${BASE_URL}/api/complete-setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'test_connection', provider: 'workspace' })
  });
  const diag = await diagRes.json();
  for (const c of diag.checks || []) {
    console.log(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.label}`);
  }
  if (!diag.ok) {
    throw new Error(`Workspace diagnostic failed: ${diag.message || JSON.stringify(diag)}`);
  }

  console.log('\n=== 2. BOOTSTRAP WORKSPACE FOLDERS (01-07) ===');
  const bootRes = await fetch(`${BASE_URL}/api/drive-upload?action=bootstrap_folders&siteName=${encodeURIComponent(SITE_NAME)}`, { headers });
  const boot = await bootRes.json();
  if (!bootRes.ok) throw new Error(`Folder bootstrap failed (${bootRes.status}): ${JSON.stringify(boot)}`);
  console.log(`  [PASS] ${boot.folders?.length || 0} folders verified inside "${boot.rootName}" (${boot.rootFolderId})`);

  console.log(`\n=== 3. UPLOAD & VERIFY ALL ${catalog.assets.length} CONTENT TYPES ===`);
  const results = [];
  for (const item of catalog.assets) {
    const filePath = path.join(MEDIA_DIR, item.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing bundled sample file: ${filePath}`);
    }
    const buf = fs.readFileSync(filePath);
    const fd = new FormData();
    fd.append('file', new File([buf], item.file, { type: item.mime }));
    fd.append('slot', item.slot);
    fd.append('title', item.title);
    fd.append('siteName', SITE_NAME);
    if (item.courseId) fd.append('courseId', item.courseId);
    if (item.lessonId) fd.append('lessonId', item.lessonId);

    const t0 = Date.now();
    const res = await fetch(`${BASE_URL}/api/drive-upload`, { method: 'POST', headers, body: fd });
    const ms = Date.now() - t0;
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(`Upload failed for ${item.slot} (${item.file}): HTTP ${res.status} ${JSON.stringify(data)}`);
    }

    let checkSummary = '';
    if (item.expectPrivate) {
      if (data.r2Mirrored) throw new Error(`Security failure: private slot ${item.slot} was mirrored to R2!`);
      const probe = await fetch(`${BASE_URL}/api/media?id=${encodeURIComponent(data.id)}`);
      if (probe.status !== 403) {
        throw new Error(`Security failure: private file ${item.file} returned HTTP ${probe.status} on /api/media`);
      }
      checkSummary = `Private /api/media -> HTTP 403 (fail-closed)`;
    } else {
      const mediaUrl = data.src.startsWith('http') ? data.src : `${BASE_URL}${data.src}`;
      const rangeRes = await fetch(mediaUrl, { headers: { Range: 'bytes=0-255' } });
      if (rangeRes.status !== 206 && rangeRes.status !== 200) {
        throw new Error(`Playback failure for ${item.file}: HTTP ${rangeRes.status}`);
      }
      checkSummary = `${data.r2Mirrored ? 'R2' : 'Drive'} Range -> HTTP ${rangeRes.status} (${rangeRes.headers.get('Content-Type')})`;
    }

    console.log(`  [PASS] ${item.slot.padEnd(17)} | ${String(ms).padStart(4)}ms | ${data.folderPath} | ${checkSummary}`);
    results.push({
      slot: item.slot,
      file: item.file,
      driveFileId: data.id,
      folderPath: data.folderPath,
      isPrivate: data.isPrivate,
      r2Mirrored: data.r2Mirrored,
      publicUrl: data.isPrivate ? null : (data.src.startsWith('http') ? data.src : `${BASE_URL}${data.src}`),
      driveWebViewLink: data.driveWebViewLink,
      checkSummary
    });
  }

  console.log('\n=== 4. SYNC MASTER INVENTORY LEDGER CSV ===');
  const prodImg = results.find((r) => r.slot === 'product_image');
  const prodDig = results.find((r) => r.slot === 'product_digital');
  const invRes = await fetch(`${BASE_URL}/api/drive-upload`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'sync_inventory',
      siteName: SITE_NAME,
      products: [
        {
          id: 'product_sample_handbook',
          sku: 'FND-BOOK-001',
          title: 'Sovereign Architecture Handbook + Digital Bundle',
          category: 'Publications & Digital',
          pricing: { basePrice: 4900, currency: 'USD', paymentType: 'full_upfront' },
          inventory: { trackInventory: true, stockQuantity: 42, lowStockThreshold: 10 },
          digitalDeliverable: prodDig ? { driveFileId: prodDig.driveFileId, fileName: prodDig.file, isPrivate: true } : null,
          image: prodImg?.publicUrl || '',
          updatedAt: new Date().toISOString()
        }
      ]
    })
  });
  const inv = await invRes.json();
  if (!invRes.ok || !inv.success) throw new Error(`Inventory CSV sync failed: ${JSON.stringify(inv)}`);
  console.log(`  [PASS] ${inv.folderPath} (Drive ID: ${inv.id})`);

  const manifestPath = path.join(MEDIA_DIR, 'sample-media-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify({
    verifiedAt: new Date().toISOString(),
    liveSite: BASE_URL,
    rootFolderId: boot.rootFolderId,
    inventoryLedger: inv,
    assets: results
  }, null, 2));

  console.log(`\nALL ${results.length + 1} STORAGE CHECKS PASSED! Local manifest saved to assets/sample-media/sample-media-manifest.json (gitignored).`);
}

main().catch((err) => {
  console.error('\nSTORAGE VERIFICATION FAILED:', err.message || err);
  process.exit(1);
});
