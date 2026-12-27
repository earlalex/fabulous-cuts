# Fabulous Cuts Scottsdale — Barbershop, Friday Night Comedy & Grooming Lounge

**"Crafting Timeless Hair Designs Just for You"** — Precision fades, straight-razor grooming, **The Fabulous Comedy Experience** every Friday night (`7:00 PM – 10:00 PM`), and **9-TV in-shop local advertising** in North Scottsdale, Arizona.

Built as a **Foundation Framework Thin Overlay Child Site (`Option B`)** powered by [`earlalex/foundation`](https://github.com/earlalex/foundation) and **Black Sage LLC** (`blacksage.one`), deployed on **Cloudflare Pages**.

- **Owner Setup & Account Guide (Start Here!):** [`CLIENT_SETUP_GUIDE.md`](./CLIENT_SETUP_GUIDE.md)
- **3-Tier Branch & Deployment Guide (`development` → `staging` → `prod`):** [`DEPLOYMENT.md`](./DEPLOYMENT.md)
- **Live Preview:** `https://fabulous-cuts-scottsdale.pages.dev/`
- **Location:** 20701 N. Scottsdale Rd, Suite 103C, Scottsdale, AZ 85255
- **Phone:** `(480) 513-1099`
- **Online Booking Promo:** Code **`SAVE5`** for `$5` off any booked grooming service

---

## What Makes Fabulous Cuts Unique

### 1. Master Barber Services & Online Chair Booking
All five grooming services support live Google Workspace calendar booking (`America/Phoenix`, 30-minute slots) across barbers **Maria**, **Marcus V.**, **Devon R.**, or **First Available**, with `$5` off when booking online using promo code **`SAVE5`**:

| Service | Duration | Walk-In | Online (`SAVE5`) |
| :--- | :--- | :---: | :---: |
| **Haircuts & Precision Fades** | 45 min | \$45 | \$40 |
| **Beard Grooming & Straight-Razor Shaving** | 30 min | \$35 | \$30 |
| **Facial Hair Design & Beard Art** | 45 min | \$55 | \$50 |
| **Hot Towel Treatments & Royal Shaves** | 40 min | \$50 | \$45 |
| **The Full Executive Package** | 75 min | \$85 | \$80 |

### 2. The Fabulous Comedy Experience (Friday Nights, 7 PM – 10 PM)
After the clippers power down every Friday evening, the shop flips into an intimate North Scottsdale stand-up comedy lounge. `site/seedFabulousCuts.js` dynamically generates the next four upcoming Friday showcases with cart-ready ticket tiers (**General Admission — \$20**, **Front-Row Barber Chair VIP Pair — \$65**, **VIP Lounge Table for 4 — \$120**), plus Friday Night screen-feature and presenting sponsor packages.

### 3. 9-TV In-Shop Digital Signage & Local Scottsdale Advertising
Captive 30–60 minute chair dwell time across **9 HD in-shop screens**, integrated with Foundation's third-party **Yodeck Digital Signage** connector (`YODECK_API_TOKEN`) to push approved sponsor spots directly to shop displays:
- **Spotlight Rotation (`$299/mo`):** 15-second HD commercial rotating 7 days/week across all 9 TVs with monthly creative swaps.
- **Prime Chair-Side & Comedy Night Takeover (`$599/mo`):** 30-second HD spot + Friday Comedy Lounge screen takeover, live emcee shoutout, and on-screen QR lead capture.
- **Full Brand Partner (`$999/mo`):** Priority 30-second 9-TV rotation, physical lounge counter display, featured shoutout on *The Fabulous Experience* web series, and 2 VIP Friday comedy tickets.

### 4. Dual-Channel Video Hub, Lookbook, Google Drive Storefront & Shop Asset Tracker
- **Video Hub (`/videos`):** Houses *The Fabulous Experience* (behind-the-chair series & Scottsdale entrepreneur interviews) and *Fabulous Comedy Clips* (live stand-up sets and crowd work).
- **Google Drive–First Grooming Store (`/shop`, `/detail`):** Small-batch grooming essentials (*Bourbon & Cedar Beard Oil*, *Scottsdale Matte Sculpting Clay*, *Eucalyptus & Charcoal Post-Shave Balm*, *Heavyweight Obsidian Tee*, *Executive Home Grooming Kit*) plus 9-TV ad packages and live products added directly from Google Drive `02_Products_&_Inventory/Catalog/` (or `/admin` / **Foundation Studio**), complete with price/attribute filters, multi-photo galleries, buyer personalization, and an automatic **Scottsdale, AZ `8.05%` sales tax filter** registered in `site/site.js`.
- **Shop Equipment & Supply Asset Tracker (`/admin` → `📦 Asset Tracker`):** Track barber chairs, clippers, 9 in-shop TVs, software licenses, and grooming consumables with QR sticker tags, low-stock alerts, maintenance logs, and Google Drive / Google Sheet sync.
- **Full-Featured Friday Comedy Ticketing (`/events`), Full-Page Smart i18n & Validated Admin:** Accessible ticket modals, multi-tier passes, full-page translation preserving protected brand nouns, compact Admin section pill nav, persistent Helpful Tips toggle, and universal form field validation.
- **Reviews & AI Concierge:** Custom `<google-reviews>` Web Component (`components/global/GoogleReviews.js`) blending live Google Business Place reviews (`/api/google-business`) with local/Firestore reviews, alongside the **Fabulous Cuts Concierge** AI chat & voice assistant (`site/preload.js`).

---

## Architecture (Foundation Thin Overlay — Option B)

This repository contains **zero forks of Foundation Core**. At build time, `build.mjs` fetches `earlalex/foundation` (or reads a sibling `../foundation-main` directory in local dev) and invokes `assembleSite()` to layer Fabulous Cuts' custom theme, pages, components, and metadata into `./dist`:

- **Obsidian & Crimson Visual System:** Deep carbon obsidian (`#0B0B0D` / `#141418`) paired with classic barbershop crimson red (`#C81E2B` / `#E63946`), oxblood burgundy (`#7F1D1D`), and brushed steel (`#D4D4DC`), pre-hydrated synchronously via `site/preload.js` and registered in Foundation's Theme Studio via `site/site.js`.
- **Instant-Render Seeding:** `site/seedFabulousCuts.js` populates services, upcoming Friday events, video channels, grooming products, gallery lookbook, reviews, blog, and podcast entries on first boot (append `?fresh=1` to bypass and test a clean-slate reset).
- **Protected i18n Nouns:** Preserves `"Fabulous Cuts"`, `"The Fabulous Comedy Experience"`, `"The Fabulous Experience"`, `"North Scottsdale"`, and `"SAVE5"` across all 6 bundled locales (`en`, `es`, `fr`, `de`, `ja`, `zh`).

---

## Project Structure

```text
fabulous-cuts/
├── build.mjs                          # Option B Thin Overlay assembler + BarberShop JSON-LD & OG SEO injection
├── package.json                       # `npm run build` / `npm run sync-core`
├── wrangler.json                      # Cloudflare Pages config (`./dist` output + `AI` binding; zero secrets)
├── _headers / _redirects              # Security headers & SPA routing rules
├── llms.txt / robots.txt / sitemap.xml
├── site/
│   ├── preload.js                     # Synchronous pre-boot Obsidian & Crimson theme, AI concierge, calendar & Yodeck config
│   ├── site.js                        # Overlay hooks (Theme Studio preset, 8.05% Scottsdale tax, i18n protected terms)
│   ├── seedFabulousCuts.js            # Services, barbers, 9-TV ad tiers, dynamic Friday comedy events, shop & media seed
│   ├── theme.css                      # Custom Obsidian & Crimson layout/card/button styles
│   └── favicon.* / apple-touch-icon.png
├── pages/                             # Bespoke page overrides overlaid onto Foundation Core
│   ├── home/                          # Services grid, Friday comedy quick-tickets, video preview & 9-TV packages
│   ├── about/                         # Shop story & master barber roster
│   ├── contact/                       # Interactive chair booking widget (`SAVE5`) & shop location
│   ├── events/                        # Friday Comedy Night schedule & ticket tiers
│   ├── gallery/                       # Lookbook (fades, beard art, hot-towel rituals, comedy nights)
│   ├── shop/                          # Grooming essentials, merch & 9-TV ad packages
│   └── videos/                        # Dual-channel video showcase
├── components/global/
│   └── GoogleReviews.js               # Custom `<google-reviews>` Web Component (API + Firestore + fallback)
├── shared/foundation-sync/
│   └── admin-manifest.mjs             # Sync manifest for Foundation Admin
└── assets/                            # Icons, 6-language locales & sample media catalog
```

---

## Local Build & Cloudflare Pages Deployment

### Prerequisites
- Node.js `>= 18.0.0`
- Access to private `earlalex/foundation` (either cloned locally at `../foundation-main` or via `FOUNDATION_GITHUB_TOKEN`)

### Build Locally

```bash
# Optional: point to a local Foundation Core checkout
# export FOUNDATION_LOCAL_PATH=/path/to/foundation

npm run build
```

This assembles the deployable static site + Cloudflare Pages Functions into `./dist` (alongside synced `functions/` and `utils/`).

### Deploy to Cloudflare Pages (3-Tier Client Fork Workflow)

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the complete `development` → `staging` → `prod` branch workflow.

1. Fork `earlalex/fabulous-cuts` into your own GitHub account (uncheck *"Copy the `main` branch only"* so `development`, `staging`, `prod`, and `main` are all copied).
2. Connect your forked repository in **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
3. Set **Production branch** to `prod`, **Build command** to `npm run build`, and **Build output directory** to `dist` (Cloudflare Pages automatically generates live preview deployments for `staging`).
4. Configure **Encrypted Secrets** in Cloudflare Pages (never add a `"vars"` block to `wrangler.json`):
   - `FOUNDATION_GITHUB_TOKEN` — Fine-grained read-only Contents PAT for `earlalex/foundation` (required for CI builds).
   - `YODECK_API_TOKEN` — Yodeck v2 API token for pushing sponsor media to the 9 in-shop TVs.
   - Standard Foundation runtime secrets (Firebase, Google Workspace Calendar/Drive, Stripe, Resend, Google Business Places) as needed.

---

## License

Released under the [MIT License](./LICENSE).
