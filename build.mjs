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

const SITE_URL = process.env.SITE_CANONICAL_URL || 'https://fabulouscuts.studio';

const HEAD_INJECT_HTML = `
  <meta name="description" content="Fabulous Cuts in Grayhawk Plaza, North Scottsdale — precision fades, hot-towel shaves, women's &amp; kids cuts, 4.9★ Google reviews &amp; online booking (SAVE5)." />
  <link rel="canonical" href="${SITE_URL}/" />
  <link rel="preload" as="image" href="./assets/media/commercial-still-15.webp" fetchpriority="high" />
  <link rel="preload" as="image" href="./assets/media/fabulous-cuts-logo.webp" fetchpriority="high" />
  <meta property="og:title" content="Fabulous Cuts Scottsdale | Premier Barbershop &amp; Grooming Salon" />
  <meta property="og:description" content="Cultured. Confident. Untouchable. Founded by Boris Shakarov &amp; Maria Shakarov in Grayhawk Plaza (20701 N. Scottsdale Rd, Suite 103C) — precision fades, hot-towel shaves, women's &amp; kids cuts, and 9-TV local ads." />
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
        "description": "North Scottsdale barbershop & salon in Grayhawk Plaza founded by master barber Boris Shakarov and Maria Shakarov alongside our licensed grooming team — precision fades, hot-towel shaves, women's & kids cuts, multi-service booking, and 9-TV local advertising."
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
              "text": "Grooming hours are Mon–Thu 9:00 AM–7:00 PM, Fri 9:00 AM–5:00 PM, Sat 9:00 AM–5:00 PM, and Sun 10:00 AM–5:00 PM with Boris Shakarov, Maria Shakarov, and our licensed barber & stylist team. Multi-service stacking and Fair Round-Robin online booking are available."
            }
          },
          {
            "@type": "Question",
            "name": "Does Fabulous Cuts host Friday Night Comedy?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes — after grooming wraps on Fridays, our space hosts our sister network The Fabulous Experience (thefabulousexperience.com) for a FREE open-mic comedy night & weekly contest (sign-ups 7:30 PM, live show 8:00–10:00 PM, complimentary pizza & drinks, donations welcomed)."
            }
          }
        ]
      },
      {
        "@type": "WebSite",
        "@id": "${SITE_URL}/#website",
        "name": "Fabulous Cuts Scottsdale",
        "url": "${SITE_URL}/",
        "dateModified": "2026-12-31",
        "creator": {
          "@type": "Organization",
          "name": "Black Sage",
          "url": "https://blacksage.one"
        },
        "contributor": [
          { "@type": "Organization", "name": "Innertainment Media", "url": "https://innertainment.media" },
          { "@type": "Person", "name": "EarlAlex", "url": "https://earlalex.com" }
        ]
      }
    ]
  }
  </script>
`;

const SEO_FALLBACK_HTML = `
  <section class="fc-ssr-fallback" style="max-width:960px;margin:0 auto;padding:4rem 1.5rem;color:#f5f5f5;">
    <h1>Fabulous Cuts Scottsdale — Premier Barbershop &amp; Grooming Salon</h1>
    <p>Cultured. Confident. Untouchable. Located at 20701 N. Scottsdale Rd, Suite 103C in Grayhawk Plaza, North Scottsdale, AZ 85255. Founded by master barber Boris Shakarov and Maria Shakarov with our licensed barber and stylist team, Fabulous Cuts holds a 4.9-star Google rating across 475+ verified North Scottsdale reviews.</p>
    <h2>Where is Fabulous Cuts Scottsdale located and what are the hours?</h2>
    <p>Visit us in Grayhawk Plaza at 20701 N. Scottsdale Rd, Suite 103C, Scottsdale, AZ 85255, serving Grayhawk, DC Ranch, Kierland, and Scottsdale. Grooming hours are Monday through Thursday 9:00 AM to 7:00 PM, Friday and Saturday 9:00 AM to 5:00 PM, and Sunday 10:00 AM to 5:00 PM. Call (480) 513-1099 or walk in.</p>
    <h2>What services are included with every haircut at Fabulous Cuts?</h2>
    <p>We offer men's skin fades, classic scissor cuts, straight-razor hot-towel shaves, beard sculpting, women's haircuts and blowouts, kids cuts and razor designs, plus spa facials and waxing. Every haircut includes our signature steamed hot towel and complimentary 1-minute massage, with $5 off online bookings using code SAVE5.</p>
    <h2>Can I stack multiple grooming services or advertise on your 9 shop TVs?</h2>
    <p>Yes — our multi-service online booking system lets you stack haircuts, beard trims, and facials in one reservation with Fair Round-Robin chair assignment. Local Scottsdale businesses can also advertise across our 9 in-shop HD screens with 30 to 60 minute captive chair dwell times.</p>
    <ul>
      <li><a href="/contact">Book Multi-Service Chair Online (Code: SAVE5)</a></li>
      <li><a href="/about">Meet Boris, Maria &amp; Our Licensed Crew</a></li>
      <li><a href="/gallery">Real North Scottsdale Haircut Lookbook</a></li>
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
    htmlTitle: 'Fabulous Cuts Scottsdale | Premier Barbershop & Grooming Salon',
    headInjectHtml: HEAD_INJECT_HTML,
    seoFallbackHtml: SEO_FALLBACK_HTML
  });
} finally {
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
}
