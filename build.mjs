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
  <meta name="description" content="Fabulous Cuts in North Scottsdale, AZ — precision fades, straight-razor grooming, live Friday Night Comedy (7–10 PM), and 9-TV local advertising. Book online!" />
  <link rel="canonical" href="https://fabulous-cuts-scottsdale.pages.dev/" />
  <meta property="og:title" content="Fabulous Cuts Scottsdale | Barbershop &amp; Comedy Lounge" />
  <meta property="og:description" content="Precision fades, straight-razor grooming, The Fabulous Comedy Experience every Friday 7 PM - 10 PM, and 9-TV in-shop advertising at 20701 N. Scottsdale Rd, Suite 103C." />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://fabulous-cuts-scottsdale.pages.dev/" />
  <meta property="og:image" content="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=80" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Fabulous Cuts Scottsdale | Barbershop &amp; Comedy Lounge" />
  <meta name="twitter:description" content="Precision fades, straight-razor grooming, Friday Night Comedy (7–10 PM), and 9-TV local advertising in North Scottsdale, AZ." />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BarberShop",
        "@id": "https://fabulous-cuts-scottsdale.pages.dev/#barbershop",
        "name": "Fabulous Cuts Scottsdale",
        "url": "https://fabulous-cuts-scottsdale.pages.dev/",
        "dateModified": "2026-12-22",
        "image": "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=80",
        "areaServed": ["Scottsdale, AZ", "North Scottsdale", "Phoenix Metro, AZ"],
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "20701 N. Scottsdale Rd, Suite 103C",
          "addressLocality": "Scottsdale",
          "addressRegion": "AZ",
          "postalCode": "85255",
          "addressCountry": "US"
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": 33.6749,
          "longitude": -111.9255
        },
        "priceRange": "$$",
        "sameAs": [
          "https://fabulous-cuts-scottsdale.pages.dev/"
        ],
        "description": "North Scottsdale barbershop offering precision fades, straight-razor grooming, live Friday Night Comedy (7 PM–10 PM), and 9-TV local business advertising."
      },
      {
        "@type": "FAQPage",
        "@id": "https://fabulous-cuts-scottsdale.pages.dev/#faq",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Where is Fabulous Cuts Scottsdale located?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Fabulous Cuts is located in North Scottsdale at 20701 N. Scottsdale Rd, Suite 103C, Scottsdale, AZ 85255, serving clients across Scottsdale and the Greater Phoenix area."
            }
          },
          {
            "@type": "Question",
            "name": "What services and events does Fabulous Cuts offer?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Fabulous Cuts offers precision fades, beard sculpting, straight-razor shaves, hair styling, The Fabulous Comedy Experience every Friday night from 7 PM to 10 PM, and 9-TV in-shop local business advertising."
            }
          },
          {
            "@type": "Question",
            "name": "How do I book an appointment online at Fabulous Cuts?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Choose your barber or stylist on our live online booking schedule, pick an open time slot, and receive instant calendar confirmation — use code SAVE5 to save $5 on your cut."
            }
          }
        ]
      }
    ]
  }
  </script>
`;

const SEO_FALLBACK_HTML = `
  <section class="fc-ssr-fallback" style="max-width:960px;margin:0 auto;padding:4rem 1.5rem;color:#f5f5f5;">
    <h1>Fabulous Cuts Scottsdale — Barbershop &amp; Friday Night Comedy Lounge</h1>
    <p>Crafting timeless hair designs at 20701 N. Scottsdale Rd, Suite 103C in North Scottsdale, AZ. Book precision fades, straight-razor grooming, and beard sculpting online with instant confirmation, or join us every Friday from 7 PM to 10 PM for live stand-up comedy.</p>
    <h2>What barber and grooming services does Fabulous Cuts offer in Scottsdale?</h2>
    <p>Our master barbers and stylists specialize in skin fades, razor lineups, hot-towel straight-razor shaves, beard sculpting, and custom hair styling tailored to every texture and occasion.</p>
    <h2>What is The Fabulous Comedy Experience on Friday nights?</h2>
    <p>Every Friday from 7 PM to 10 PM, Fabulous Cuts transforms into North Scottsdale's premier intimate comedy lounge featuring touring and local stand-up comics, refreshments, and 9-TV local business sponsor spotlights.</p>
    <ul>
      <li><a href="/book">Book a Barber or Stylist Online (Code: SAVE5)</a></li>
      <li><a href="/events">Friday Night Comedy Lounge (7 PM – 10 PM)</a></li>
      <li><a href="/shop">Grooming Products &amp; 9-TV Local Advertising</a></li>
      <li><a href="/contact">Directions &amp; Contact — 20701 N. Scottsdale Rd, Suite 103C</a></li>
    </ul>
    <p><time datetime="2026-12-22">Updated December 22, 2026</time></p>
  </section>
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
    htmlTitle: 'Fabulous Cuts Scottsdale | Barbershop & Comedy Lounge',
    headInjectHtml: HEAD_INJECT_HTML,
    seoFallbackHtml: SEO_FALLBACK_HTML
  });
} finally {
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
}
