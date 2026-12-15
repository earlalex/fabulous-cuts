# Foundation Framework

**A zero-build, cloud-native ES Module web framework powered by ProtectJS v3 (compiled runtime contracts, boundary validation & zero-proxy reactive signals) and Cloudflare Pages Functions.**

[![Version](https://img.shields.io/badge/version-2.1.1-blue.svg)](#)
[![Zero Build](https://img.shields.io/badge/frontend-zero--build%20ESM-brightgreen.svg)](#)
[![Engine](https://img.shields.io/badge/ProtectJS-v3.1.0-indigo.svg)](#protectjs-v3-core-engine)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)

Foundation gives developers, agencies, and founders a complete, sovereign web platform that runs natively in modern browsers (`<script type="module" src="./index.js">`) with **zero client-side bundler** (no Vite, Webpack, or Babel required to deploy), backed by **22 edge serverless endpoints** (`functions/api/`), a **Hybrid Private Google Workspace Shared Drive + Cloudflare R2 Public Streaming CDN**, and a guided **5-Step Zero-Secret Setup Wizard**.

---

## Key Features

- **Zero-Build Native ES Modules:** Deploy the repository root directly to Cloudflare Pages, Vercel, Netlify, GitHub Pages, Apache, Nginx, or IIS — no frontend compilation pipeline.
- **ProtectJS v3 Runtime Engine:** Every core singleton (`Store`, `Router`, `ConfigManager`, `AuthManager`, `PluginManager`, `HookManager`, `Validator`, `ContentDB`) runs on **ProtectJS v3.0.0** via [`core/protect.js`](./core/protect.js) with pre-compiled monomorphic validators, `__boundary: true` edge contracts, configurable runtime modes (`strict` | `fast` | `boundary` | `off`), fail-safe `onViolation` policies, and **Zero-Proxy fine-grained reactive signals** (`store.select()`, `createSignal()`, `createReactiveStore()`).
- **Hybrid Google Workspace Shared Drive + Cloudflare R2 Media & Inventory Pipeline:** Zero-trust server-brokered uploads (`functions/api/drive-upload.js`, `utils/drive-storage-edge.js`) archive every asset privately in a clean numbered Workspace tree (`01_Branding_&_Site_Assets` through `07_Corporate_Binder`), mirror approved public media to Cloudflare R2 (`MEDIA_BUCKET`) with full HTTP `206` Range streaming (`functions/api/media.js`), auto-sync `Master_Inventory_Ledger.csv` for products/stock, and quarantine Editor content uploads in `Pending_Review/` until approved by the Workspace Owner. See the complete manual setup guide in [**`docs/WORKSPACE_DRIVE_R2_SETUP.md`**](./docs/WORKSPACE_DRIVE_R2_SETUP.md).
- **Turnkey 5-Step Zero-Secret Setup Wizard & Clean Handoff:** Fresh deployments boot into `<master-setup-wizard>` with live **"Verify All Cloudflare Secrets"** diagnostics across **8 service groups** (Firebase, Workspace Drive & R2, AI, Payments, Telephony, Security, Analytics, Email), dynamic `npx wrangler pages secret put` command generation, and one-click `npm run handoff:clean` resets.
- **Isolated Local Developer Harness:** Test all 22 Cloudflare Pages Functions locally with your own API keys in gitignored `.dev.vars` or browser-only **Local Dev Sandbox Mode** (`sessionStorage`) without leaking credentials into shared defaults, `wrangler.json`, or Git.
- **Full-Stack Modular Architecture:** Built-in reactive immutable store, 6-role RBAC SPA router with 19 on/off configurable optional services, Web Components library, live Plugins engine with instant pause/activate, multi-language i18n, WCAG contrast-aware Theme Engine + custom footer, and Admin Command Center.
- **Hardened Edge API Endpoints (`functions/api/`):** Cryptographic Stripe HMAC-SHA256 webhook verification, Web Crypto RS256 Firebase/Drive Service Account OAuth2 token minting (`utils/firebase-admin-edge.js`), atomic Firestore download token redemption with `Content-Disposition` sanitization, XML-escaped TwiML SMS/Voice webhooks, and VirusTotal `security_scans` auditing aligned with [`firestore.rules`](./firestore.rules).

---

## Quick Start (2 Minutes)

### Prerequisites
- Node.js `>= 18.0.0` (used strictly for local Wrangler dev server and Vitest testing; not required for static frontend hosting)

### 1. Clone & Install Dev Tooling

```bash
git clone https://github.com/earlalex/foundation.git
cd foundation
npm install
```

### 2. Configure Local Secrets (Optional for Live API Testing)

```bash
cp .dev.vars.example .dev.vars
# Edit .dev.vars with your local test keys (strictly gitignored)
```

### 3. Start Local Edge Dev Server

```bash
npm run dev
# Launches Wrangler Pages Dev at http://127.0.0.1:8788
```

On first launch (`isInstalled: false`), Foundation automatically opens the **First-Run Setup Wizard**:
- Toggle **Local Dev Sandbox Mode** (`sessionStorage` only) to test personal keys safely.
- Click **"Test Connection"** on Steps 2–7 to verify keys against `/api/complete-setup`.
- After setup, visit `/admin` and use the `localhost`-only **"Enter Local Dev Admin (ProtectJS Contract)"** button to explore the full Admin Command Center.

### 4. Run Automated Tests

```bash
npm test            # Runs 29 Vitest specs (Drive+R2 RBAC, Backend Security, ProtectJS, Store, Router, Wizards)
npm run test:watch  # Watch mode for active development
```

### 5. Prepare a Clean Client / Open-Source Handoff

```bash
npm run handoff:clean
```
Removes `.dev.vars`, `.wrangler/`, and test artifacts while preserving `.dev.vars.example` and resetting `wrangler.json` (`FOUNDATION_INSTALLED: "false"`). See [HANDOFF.md](./HANDOFF.md) for the complete 5-minute client deployment guide.

---

## Architecture & Directory Map

```text
foundation/
├── index.html / 200.html / 404.html  # Zero-build SPA shells + SEO microdata
├── index.js                          # ES Module bootloader (loads core/protect.js first)
├── sw.js                             # Production Service Worker cache
├── core/                             # ProtectJS-hardened framework singletons
│   ├── protect.js                    # Embedded ProtectJS v3.0.0 engine (compiled contracts, signals & boundaries)
│   ├── store.js                      # Immutable reactive Store + Zero-Proxy signals (`store.select`, `createSignal`, `createReactiveStore`)
│   ├── config.js                     # ConfigManager, Dev Sandbox Mode & Handoff Reset
│   ├── auth.js                       # AuthManager (Firebase Auth + localhost Dev Bypass)
│   ├── db.js / db-*.js               # ContentDB (Firestore + offline outbox + localStorage)
│   ├── hooks.js                      # HookManager (addAction / doAction / applyFilters)
│   ├── plugins.js                    # PluginManager registry
│   ├── validator.js                  # Runtime schema Validator + compiled boundary checks (`compileSchema`, `validateBoundary`, `createBoundary`)
│   ├── theme.js / i18n.js / logger.js
├── router/router.js                  # Protected SPA Router, RBAC guards & JSON-LD SEO
├── components/global/                # Native Web Components (Navbar, Footer, Cards, etc.)
├── pages/                            # Lazy-loaded route views & Admin Command Center
│   ├── admin/components/             # MasterSetupWizard & AdminSetupCard
│   └── home/, docs/, shop/, ...      # Public SPA pages
├── schemas/                          # Data validation schemas & registry.js
├── docs/
│   └── WORKSPACE_DRIVE_R2_SETUP.md   # Deep-dive manual setup guide for Google Workspace Shared Drive + R2 CDN
├── functions/api/                    # 22 Cloudflare Pages Serverless Edge Functions (incl. drive-upload.js & media.js)
├── utils/
│   ├── firebase-admin-edge.js        # Scope-aware RS256 Service Account OAuth2 minter (Firestore & Drive)
│   └── drive-storage-edge.js         # Shared Drive 01_..07_ taxonomy, R2 mirror, policy & CSV inventory ledger
├── scripts/handoff-clean.mjs         # One-command clean-slate handoff script
├── tests/                            # Browser test suites + 29 Vitest specs (tests/vitest/)
├── firestore.rules                   # Production Firestore 6-role RBAC & media_assets security rules
└── wrangler.json, vercel.json, netlify.toml, .htaccess, nginx.conf, web.config
```

---

## ProtectJS v3 Core Engine

Foundation boots `./core/protect.js` (**ProtectJS v3.0.0**) before any singleton is instantiated. All core engines are sealed via `__Protect__(false, class ...)`:

- **Locked Inheritance & `new` Enforcement:** `class Rogue extends Store {}` throws `TypeError`.
- **Protected `__` Encapsulation & Clean Serialization:** External reads/writes to `store.__state`, `authManager.__user`, `router.__routesManifest`, or `configManager.__activeConfig` throw `ReferenceError` in `strict` mode and stay hidden from `Object.keys()`, `Reflect.ownKeys()`, `JSON.stringify()`, and `toPlain()` / `structuredClone()`.
- **Pre-Compiled Contracts & Runtime Modes:** Public methods declare `this.__Interface__` schemas compiled once into monomorphic V8 validators and tagged with `__boundary: true` on untrusted entry points. Use `configureProtect({ mode, onViolation })` to choose `'strict'` (default), `'fast'` (Zero-Proxy WeakMap vault), `'boundary'` (edge methods only), or `'off'`, plus fail-safe `onViolation: 'warn' | 'silent' | fn` in production.
- **Zero-Proxy Fine-Grained Reactivity (`core/store.js`):** Build high-frequency reactive UI without full-tree re-renders using `store.select('theme')`, `createSignal(initial, type)`, and `createReactiveStore(initial, schema)`.
- **Compiled Edge Validation (`core/validator.js`):** Validate forms, API responses, and `localStorage` once at system boundaries via `compileSchema`, `validateBoundary`, and `createBoundary` with non-throwing `{ ok, data, error, issues }` results.
- **Security Model Note:** ProtectJS enforces in-process encapsulation, contract safety, and edge input validation in the client runtime—never as a substitute for server-side authentication, Firestore rules (`firestore.rules`), or Cloudflare Pages Function authorization (`functions/api/`).

---

## Multi-Host Deployment

Foundation ships pre-configured deployment files at the repository root:

| Platform | Config File | Backend `/api/*` Functions | Notes |
| :--- | :--- | :--- | :--- |
| **Cloudflare Pages** *(Recommended)* | `wrangler.json`, `_headers`, `_redirects` | Full (all 22 functions + R2) | Build command: *(empty)*, Output dir: `./` — keep `"vars"` out of `wrangler.json` so secrets persist |
| **Vercel** | `vercel.json` | Static SPA | SPA rewrites included |
| **Netlify** | `netlify.toml`, `_redirects` | Static SPA | Drag-and-drop or Git deploy |
| **GitHub Pages** | `200.html`, `404.html` | Static SPA | Works on root or subpath repos |
| **Apache / Nginx / IIS** | `.htaccess`, `nginx.conf`, `web.config` | Static SPA | Drop into web root |

Detailed deployment, secret-binding, and storage setup steps live in [HANDOFF.md](./HANDOFF.md) and [**`docs/WORKSPACE_DRIVE_R2_SETUP.md`**](./docs/WORKSPACE_DRIVE_R2_SETUP.md).

---

## Contributing

We welcome contributions of all sizes — from bug fixes and new Web Components to edge integrations, accessibility improvements, and documentation!

### Quick Contributor Guide

1. **Fork & Clone:** Fork this repository and create a branch (`feat/<name>` or `fix/<name>`).
2. **Respect Core Rules:**
   - **Zero-Build Frontend:** Never require Webpack/Vite/Babel to run `index.html` / `index.js`.
   - **Zero Secrets in Git:** Never commit real API keys, tokens, or `.dev.vars`.
   - **ProtectJS Contracts:** Any new core singleton in `core/` should be wrapped in `__Protect__(false, class ...)`.
3. **Add Tests:** Add browser tests in `tests/` and/or Vitest specs in `tests/vitest/`.
4. **Verify & Clean:** Run `npm test` (must pass 100%) and `npm run handoff:clean` before committing.
5. **Open a Pull Request:** Follow the PR checklist.

### Good First Contributions

- New reusable Web Components in `components/global/`.
- Additional language packs in `assets/locales/`.
- New themes or accessibility enhancements in `core/theme.js`.
- Additional provider diagnostics in `functions/api/complete-setup.js`.
- More unit/integration specs under `tests/vitest/`.

Read [CONTRIBUTING.md](./CONTRIBUTING.md) for step-by-step recipes on adding a new Page, Component, Schema, Plugin, or Edge API endpoint, and review our [Code of Conduct](./CODE_OF_CONDUCT.md).

---

## License

Released under the [MIT License](./LICENSE). Free for open-source and commercial use.
