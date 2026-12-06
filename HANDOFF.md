# Foundation Framework — Client & Deployment Handoff Guide

Welcome to **Foundation** — a zero-build, ES Module web framework hardened with **ProtectJS** (`core/protect.js`) and backed by Cloudflare Pages Functions (`functions/api/`).

This repository has been reset to a **Clean-Slate First-Run State** (`isInstalled: false`, zero preloaded credentials). Follow the steps below to deploy and launch the interactive First-Run Setup Wizard in under 5 minutes.

---

## 1. Choose Your Deployment Target

Foundation requires **no client-side build step** (no Vite, Webpack, or Babel). Deploy the root directory directly:

### Option A: Cloudflare Pages *(Recommended — Full Backend Functions)*
1. Connect this repository in the **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
2. Set **Build command:** *(leave empty)* and **Build output directory:** `./`.
3. Deploy — Cloudflare automatically serves all 20 serverless endpoints under `/api/*` from `functions/api/`.
4. Bind your production secrets in **Settings → Environment Variables (Encrypted)** or via Wrangler CLI (see Section 3).

### Option B: Vercel / Netlify / GitHub Pages
- **Vercel:** Pre-configured via `vercel.json` (SPA rewrites included). Deploy with `npx vercel --prod`.
- **Netlify:** Pre-configured via `netlify.toml` and `_redirects`. Drag-and-drop or connect your Git repo.
- **GitHub Pages:** Enable GitHub Pages from the repository root (`200.html` and `404.html` handle SPA routing).

### Option C: Apache / Nginx / IIS / Docker
- **Apache:** `.htaccess` handles SPA rewrites and security headers automatically.
- **Nginx:** Use the included `nginx.conf` template.
- **IIS / Azure Static Web Apps:** `web.config` is included at the root.

---

## 2. Run the 5-Minute First-Run Setup Wizard

1. Open your deployed site (or run `npm run dev` locally at `http://localhost:8788`).
2. Because `isInstalled` is `false`, Foundation automatically launches the **Master Setup Wizard**.
3. Choose **Mode A (Conversational AI Architect)** or **Mode B (7-Step Blueprint Form)**:
   - **Step 1:** Site Title, Domain, Admin Email, Support Email
   - **Step 2:** Firebase (`FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`) & Google Workspace OAuth
   - **Step 3:** AI Providers (`GEMINI_API_KEY` and/or `OPENAI_API_KEY`)
   - **Step 4:** Payments & Payouts (`STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `WISE_API_KEY`)
   - **Step 5:** Telephony SMS/Voice (`TWILIO_*` or `TELNYX_*`)
   - **Step 6:** Security & Scanning (`VIRUSTOTAL_API_KEY`, OWASP ZAP)
   - **Step 7:** Analytics & SEO (`GA4_MEASUREMENT_ID`, Looker Studio)
4. Click **"Test Connection"** on each step to verify your live credentials immediately before completing setup.
5. Click **"Finish Installation & Lock State"** to lock configuration and enter the Admin Command Center (`/admin`).

---

## 3. Binding Production Secrets (Cloudflare Pages CLI)

Never commit API keys to `wrangler.json` or Git. Bind secrets securely using Wrangler or the Cloudflare Dashboard:

```bash
# Authenticate Wrangler once
npx wrangler login

# Bind core backend secrets (repeat for each service you enable)
npx wrangler pages secret put FIREBASE_PROJECT_ID
npx wrangler pages secret put FIREBASE_API_KEY
npx wrangler pages secret put GEMINI_API_KEY
npx wrangler pages secret put STRIPE_SECRET_KEY
npx wrangler pages secret put STRIPE_WEBHOOK_SECRET
npx wrangler pages secret put VIRUSTOTAL_API_KEY
npx wrangler pages secret put ADMIN_TOKEN
```

For local development testing with your own keys:
```bash
cp .dev.vars.example .dev.vars
# Edit .dev.vars with your keys (gitignored automatically)
npm run dev
```

---

## 4. Preparing a Clean Handoff Again (For Agencies & Developers)

Before transferring a copy of this repository to another team or client:
1. Run `npm run handoff:clean` in the terminal (removes `.dev.vars`, `.wrangler/`, test artifacts, and resets `wrangler.json`).
2. In your browser Admin panel (`/admin` → **Site Settings**), click **"Prepare Clean Handoff"** to wipe browser `localStorage`, `sessionStorage`, and IndexedDB caches and reset the app to the First-Run Setup Wizard.
