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
  <link rel="canonical" href="https://fabulous-cuts-scottsdale.pages.dev/" />
  <meta property="og:title" content="Fabulous Cuts — Scottsdale Barbershop &amp; Friday Night Comedy Lounge" />
  <meta property="og:description" content="Precision fades, straight-razor grooming, The Fabulous Comedy Experience every Friday 7 PM - 10 PM, and 9-TV in-shop advertising at 20701 N. Scottsdale Rd, Suite 103C." />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://fabulous-cuts-scottsdale.pages.dev/" />
  <meta property="og:image" content="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&amp;fit=crop&amp;w=1200&amp;q=80" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Fabulous Cuts — Scottsdale Barbershop &amp; Friday Night Comedy Lounge" />
  <meta name="twitter:description" content="Precision fades, straight-razor grooming, Friday Night Comedy (7–10 PM), and 9-TV local advertising in North Scottsdale, AZ." />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "BarberShop",
    "name": "Fabulous Cuts",
    "url": "https://fabulous-cuts-scottsdale.pages.dev/",
    "image": "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=80",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "20701 N. Scottsdale Rd, Suite 103C",
      "addressLocality": "Scottsdale",
      "addressRegion": "AZ",
      "postalCode": "85255",
      "addressCountry": "US"
    },
    "priceRange": "$$",
    "description": "North Scottsdale barbershop offering precision fades, straight-razor grooming, live Friday Night Comedy (7 PM–10 PM), and 9-TV local business advertising."
  }
  </script>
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
