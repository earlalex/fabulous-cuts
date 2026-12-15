#!/usr/bin/env node
/**
 * build.mjs — Fabulous Cuts Scottsdale Thin Overlay Builder (Option B)
 *
 * Pulls Foundation Core (`earlalex/foundation` in CI, or local sibling `../foundation-main` in dev)
 * and overlays Fabulous Cuts' `site/`, bespoke `pages/`, custom `components/`, `assets/`,
 * `wrangler.json`, and `_headers` into `./dist` (plus root `functions/` + `utils/`).
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const SITE_ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const FOUNDATION_REPO = process.env.FOUNDATION_REPO || 'https://github.com/earlalex/foundation.git';
const FOUNDATION_REF = process.env.FOUNDATION_REF || 'main';
const IS_CI = Boolean(process.env.CI || process.env.CF_PAGES);

const localCore = process.env.FOUNDATION_LOCAL_PATH || path.resolve(SITE_ROOT, '..', 'foundation-main');
let corePath = '';
let tempDir = '';

if (!IS_CI && fs.existsSync(path.join(localCore, 'scripts', 'assemble-site.mjs'))) {
  corePath = localCore;
} else {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'foundation-bootstrap-'));
  const token = (process.env.FOUNDATION_GITHUB_TOKEN || process.env.GITHUB_TOKEN || '').trim();
  const cloneArgs = [];
  if (token && FOUNDATION_REPO.startsWith('https://github.com/')) {
    const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
    cloneArgs.push('-c', `http.https://github.com/.extraheader=AUTHORIZATION: basic ${basic}`);
  }
  cloneArgs.push('clone', '--depth', '1', '--branch', FOUNDATION_REF, FOUNDATION_REPO, tempDir);
  try {
    execFileSync('git', cloneArgs, { stdio: 'inherit' });
  } catch (err) {
    console.error('[Foundation Build]: Failed to clone Foundation core. Because earlalex/foundation is private, add FOUNDATION_GITHUB_TOKEN (fine-grained read-only Contents PAT for earlalex/foundation) as a Cloudflare Pages Encrypted Secret.');
    process.exit(1);
  }
  corePath = tempDir;
}

const HEAD_INJECT_HTML = `
  <meta name="description" content="Crafting Timeless Hair Designs Just for You. Precision fades, straight-razor grooming, live Friday night comedy (7 PM - 10 PM), and 9-TV local advertising in North Scottsdale. Book online &amp; save $5 (Code: SAVE5)." />
  <meta property="og:title" content="Fabulous Cuts — Scottsdale Barbershop &amp; Friday Night Comedy Lounge" />
  <meta property="og:description" content="Precision fades, straight-razor grooming, The Fabulous Comedy Experience every Friday 7 PM - 10 PM, and 9-TV in-shop advertising at 20701 N. Scottsdale Rd, Suite 103C." />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&amp;fit=crop&amp;w=1200&amp;q=80" />
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='16' fill='%230E1012'/><text x='50%' y='66%' font-size='56' text-anchor='middle' fill='%23C89B3C'>💈</text></svg>" />
`;

try {
  const { assembleSite } = await import(pathToFileURL(path.join(corePath, 'scripts', 'assemble-site.mjs')).href);
  assembleSite({
    siteRoot: SITE_ROOT,
    outDir: path.join(SITE_ROOT, 'dist'),
    foundationRepo: FOUNDATION_REPO,
    foundationRef: FOUNDATION_REF,
    localFoundationPath: corePath,
    siteName: 'fabulous-cuts-scottsdale',
    htmlTitle: 'Fabulous Cuts | Barbershop, Friday Night Comedy & Grooming Lounge — Scottsdale, AZ',
    headInjectHtml: HEAD_INJECT_HTML
  });
} finally {
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
}
