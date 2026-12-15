# Foundation Framework — Client & Deployment Handoff Guide

Welcome to **Foundation** — a zero-build, ES Module web framework hardened with **ProtectJS** (`core/protect.js`) and backed by Cloudflare Pages Functions (`functions/api/`).

This repository has been reset to a **Clean-Slate First-Run State** (`isInstalled: false`, zero preloaded credentials). Follow the steps below to deploy and launch the interactive First-Run Setup Wizard in under 5 minutes.

---

## 1. Choose Your Deployment Target

Foundation requires **no client-side build step** (no Vite, Webpack, or Babel). Deploy the root directory directly:

### Option A: Cloudflare Pages *(Recommended — Full Backend Functions + R2 CDN)*
1. Connect this repository in the **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
2. Set **Build command:** *(leave empty)* and **Build output directory:** `./`.
3. Deploy — Cloudflare automatically serves all **22 serverless endpoints** under `/api/*` from `functions/api/`.
4. Bind your production secrets strictly as **Encrypted Secrets (`secret_text`)** in **Settings → Variables & Secrets** or via Wrangler CLI (see Section 3).
   - **Zero-Secret Rule:** NEVER add `"vars"` to `wrangler.json`. Keeping `"vars"` out of `wrangler.json` ensures Cloudflare Pages encrypted secrets persist across every Git push, while `r2_buckets` in `wrangler.json` cleanly binds your R2 public media bucket (`MEDIA_BUCKET`).

### Option B: Vercel / Netlify / GitHub Pages
- **Vercel:** Pre-configured via `vercel.json` (SPA rewrites included). Deploy with `npx vercel --prod`.
- **Netlify:** Pre-configured via `netlify.toml` and `_redirects`. Drag-and-drop or connect your Git repo.
- **GitHub Pages:** Enable GitHub Pages from the repository root (`200.html` and `404.html` handle SPA routing).

### Option C: Apache / Nginx / IIS / Docker
- **Apache:** `.htaccess` handles SPA rewrites and security headers automatically.
- **Nginx:** Use the included `nginx.conf` template.
- **IIS / Azure Static Web Apps:** `web.config` is included at the root.

---

## 2. Run the 5-Step Zero-Secret Setup Wizard

1. Open your deployed site (or run `npm run dev` locally at `http://localhost:8788`).
2. Because `isInstalled` is `false`, Foundation launches the **Master Setup Wizard** (with an AI secret-paste redaction shield).
3. Complete the 5 browser-safe steps:
   - **Step 1:** Site Title, Domain, Admin Email, Support Email & Optional Modules (19 on/off toggles)
   - **Step 2:** Browser-safe Public IDs only (Firebase Web Config, Stripe Publishable Key, GA4 ID)
   - **Step 3:** Copy the auto-generated `npx wrangler pages secret put` CLI commands tailored to your enabled modules
   - **Step 4:** Click **"Verify All Cloudflare Secrets"** (`/api/complete-setup`, `provider: "all"`) to live-ping all **8 service groups** (Firebase, Workspace Drive + R2, AI, Payments, Telephony, Security, Analytics, Email)
   - **Step 5:** Lock installation and open the Admin Command Center (`/admin`)

---

## 3. Binding Production Secrets & Hybrid Storage (Cloudflare Pages + Google Workspace Drive + R2)

> **Full Step-by-Step Manual Setup Guide:** For a complete click-by-click walkthrough covering GCP Service Account creation, Google Workspace Shared Drive least-privilege (`Content Manager`) scoping, Cloudflare R2 bucket creation, Editor `Pending_Review/` quarantine, and troubleshooting, read [**`docs/WORKSPACE_DRIVE_R2_SETUP.md`**](./docs/WORKSPACE_DRIVE_R2_SETUP.md).

Never commit API keys to `wrangler.json`, Firestore, or Git. Bind secrets strictly as Cloudflare Pages Encrypted Secrets:

```bash
# Authenticate Wrangler once
npx wrangler login

# Core Firebase & Google Workspace Shared Drive secrets
npx wrangler pages secret put FIREBASE_PROJECT_ID --project-name foundation
npx wrangler pages secret put FIREBASE_API_KEY --project-name foundation
npx wrangler pages secret put FIREBASE_APP_ID --project-name foundation
npx wrangler pages secret put FIREBASE_AUTH_DOMAIN --project-name foundation
npx wrangler pages secret put FIREBASE_SERVICE_ACCOUNT_JSON --project-name foundation
npx wrangler pages secret put GOOGLE_SHARED_DRIVE_ID --project-name foundation
npx wrangler pages secret put GOOGLE_DRIVE_ROOT_FOLDER_ID --project-name foundation

# Optional module secrets (bind only what you enable)
npx wrangler pages secret put GEMINI_API_KEY --project-name foundation
npx wrangler pages secret put STRIPE_SECRET_KEY --project-name foundation
npx wrangler pages secret put STRIPE_WEBHOOK_SECRET --project-name foundation
npx wrangler pages secret put RESEND_API_KEY --project-name foundation
npx wrangler pages secret put VIRUSTOTAL_API_KEY --project-name foundation
npx wrangler pages secret put ADMIN_TOKEN --project-name foundation
```

### Quick Hybrid Storage Activation Summary (Google Workspace Shared Drive + Cloudflare R2)
1. **Google Cloud:** Enable **Google Drive API** on your Firebase GCP project and download a Firebase Admin SDK Service Account JSON key (bind as `FIREBASE_SERVICE_ACCOUNT_JSON`).
2. **Google Workspace:** Create a **Shared Drive** (e.g., `Foundation Master Storage`), add the Service Account `client_email` strictly as **Content Manager** (never Manager), and bind its ID to `GOOGLE_SHARED_DRIVE_ID` and `GOOGLE_DRIVE_ROOT_FOLDER_ID`.
3. **Cloudflare R2:** Enable **R2** in the Cloudflare Dashboard, create bucket `foundation-media`, and declare `r2_buckets: [{ "binding": "MEDIA_BUCKET", "bucket_name": "foundation-media" }]` in `wrangler.json` (with **no `"vars"` block**).
4. **Firestore Rules:** Publish [`firestore.rules`](./firestore.rules) in Firebase Console → Firestore Database → Rules.
5. **Initialize Folders:** Sign into `/admin` → **Media & Radio** → click **📁 Initialize Workspace Folders (01–07)** to create the numbered folder tree (`01_Branding_&_Site_Assets` through `07_Corporate_Binder`) and verify both Workspace Drive and R2 CDN report green.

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
