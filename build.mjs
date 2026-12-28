#!/usr/bin/env node
/**
 * build.mjs — Fabulous Cuts Scottsdale Site Builder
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
    console.error('[Build]: Missing FOUNDATION_GITHUB_TOKEN for core build assembly.');
    process.exit(1);
  }
  corePath = tempDir;
}

const SITE_URL = process.env.SITE_CANONICAL_URL || 'https://fabulous-cuts.pages.dev';

const HEAD_INJECT_HTML = `
  <meta name="description" content="Fabulous Cuts in Grayhawk Plaza, North Scottsdale — Men's, Women's &amp; Kids haircuts, skin fades, hot-towel shaves, signature 1-min massage, Friday Comedy Lounge (6–10 PM) &amp; 9-TV local ads. Book online!" />
  <link rel="canonical" href="${SITE_URL}/" />
  <meta property="og:title" content="Fabulous Cuts Scottsdale | Barbershop, Salon &amp; Friday Comedy Lounge" />
  <meta property="og:description" content="Cultured. Confident. Untouchable. Master barbers &amp; stylists in Grayhawk Plaza (20701 N. Scottsdale Rd, Suite 103C), live Friday Night Comedy (6–10 PM), and 9-TV local business advertising." />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${SITE_URL}/" />
  <meta property="og:image" content="${SITE_URL}/assets/media/commercial-still-15.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Fabulous Cuts Scottsdale | Barbershop, Salon &amp; Friday Comedy Lounge" />
  <meta name="twitter:description" content="Precision fades, straight-razor grooming, women's &amp; kids cuts, Friday Comedy (6–10 PM), and 9-TV local advertising in North Scottsdale, AZ." />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BarberShop",
        "@id": "${SITE_URL}/#barbershop",
        "name": "Fabulous Cuts",
        "alternateName": "Fabulous Cuts Scottsdale",
        "url": "${SITE_URL}/",
        "telephone": "+1-480-513-1099",
        "email": "contact@thefabulousexperience.com",
        "logo": "${SITE_URL}/assets/media/fabulous-cuts-logo.png",
        "image": [
          "${SITE_URL}/assets/media/commercial-still-15.jpg",
          "${SITE_URL}/assets/media/shop-floor-scottsdale.jpg",
          "${SITE_URL}/assets/media/grayhawk-plaza-aerial.jpg"
        ],
        "areaServed": ["Scottsdale, AZ", "North Scottsdale", "Grayhawk", "DC Ranch", "Kierland", "Phoenix Metro, AZ"],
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
          "latitude": 33.6746565,
          "longitude": -111.9235008
        },
        "openingHoursSpecification": [
          { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday"], "opens": "09:00", "closes": "19:00" },
          { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Friday", "Saturday"], "opens": "09:00", "closes": "17:00" },
          { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Sunday"], "opens": "10:00", "closes": "17:00" }
        ],
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "4.9",
          "reviewCount": "475"
        },
        "priceRange": "$$",
        "sameAs": [
          "https://www.youtube.com/@fabulousexperience-scottsdale",
          "https://www.youtube.com/@thefabulousstudio",
          "https://www.instagram.com/fabulouscomedyexperience/",
          "https://thefabulousexperience.com",
          "https://borisshakarov.website"
        ],
        "description": "North Scottsdale barbershop & salon in Grayhawk Plaza led by master barber Boris Shakarov and an 8-person crew — precision fades, hot-towel shaves, women's & kids cuts, Friday Comedy Lounge (6–10 PM), and 9-TV local advertising."
      },
      {
        "@type": "FAQPage",
        "@id": "${SITE_URL}/#faq",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Where is Fabulous Cuts Scottsdale located?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Fabulous Cuts is located in Grayhawk Plaza in North Scottsdale at 20701 N. Scottsdale Rd, Suite 103C, Scottsdale, AZ 85255, serving Grayhawk, DC Ranch, Kierland, and Scottsdale."
            }
          },
          {
            "@type": "Question",
            "name": "What are Fabulous Cuts' hours and team schedules?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Grooming hours are Mon–Thu 9:00 AM–7:00 PM, Fri 9:00 AM–5:00 PM, Sat 9:00 AM–5:00 PM, and Sun 10:00 AM–5:00 PM across 8 master barbers and stylists: Boris, Maria, Vilma, Irina, Freddi, Ellis, Lolli, and Tammy."
            }
          },
          {
            "@type": "Question",
            "name": "What is The Fabulous Comedy Experience on Friday nights?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Every Friday night (18+), Fabulous Cuts flips into an intimate North Scottsdale stand-up comedy & entrepreneur networking lounge from 6:00 PM to 10:00 PM MST (Doors & Networking 6 PM, Live Show 7–10 PM) hosted with Nick Stamos."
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
    <h1>Fabulous Cuts Scottsdale — Barbershop, Salon &amp; Friday Night Comedy Lounge</h1>
    <p>Cultured. Confident. Untouchable. Located at 20701 N. Scottsdale Rd, Suite 103C in Grayhawk Plaza, North Scottsdale, AZ 85255. Book precision fades, straight-razor shaves, beard trims, women's haircuts, kids cuts, and facials online with Boris, Maria, Vilma, Irina, Freddi, Ellis, Lolli, or Tammy — every cut includes our signature hot towel and complimentary 1-minute massage.</p>
    <h2>Friday Night Comedy Lounge (6:00 PM – 10:00 PM MST)</h2>
    <p>Every Friday evening, Fabulous Cuts transforms into The Fabulous Comedy Experience — doors and Scottsdale entrepreneur networking at 6:00 PM, live stand-up comedy &amp; open mic 7:00 PM – 10:00 PM.</p>
    <ul>
      <li><a href="/contact">Book a Barber or Stylist Online (Code: SAVE5)</a></li>
      <li><a href="/about">Meet Our 8 Barbers &amp; Stylists + Schedules</a></li>
      <li><a href="/events">Friday Night Comedy Lounge (6 PM – 10 PM)</a></li>
      <li><a href="/shop">Grooming Essentials &amp; 9-TV Local Advertising</a></li>
    </ul>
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
    htmlTitle: 'Fabulous Cuts Scottsdale | Barbershop, Salon & Friday Comedy Lounge',
    headInjectHtml: HEAD_INJECT_HTML,
    seoFallbackHtml: SEO_FALLBACK_HTML
  });
} finally {
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
}
