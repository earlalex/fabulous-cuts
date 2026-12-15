# Google Workspace Shared Drive + Cloudflare R2 Hybrid Storage — Complete Architecture & Manual Setup Guide

This manual explains **how Foundation's Hybrid Storage, Media Streaming, Inventory Ledger, and Zero-Trust Editor Approval Pipeline work**, and walks you step-by-step through configuring every piece **completely manually from scratch** on any new Foundation deployment.

---

## 1. Architecture Overview (Why Hybrid Private Drive + R2 CDN?)

Traditional website uploaders that authenticate Google Drive inside the browser (`signInWithPopup`) break down for teams and public media:
- Every team member who signs in uploads files into **their own personal Drive** instead of the company's central Workspace Drive.
- Sharing the Workspace Owner's Google login with Editors compromises the entire organization.
- Serving MP3/M4A/MP4 audio or video via Google's image CDN (`lh3.googleusercontent.com/d/...`) fails to stream, and raw `drive.google.com/uc` links hit bandwidth quotas and break iOS/Safari seeking (`HTTP 206 Partial Content`).

Foundation solves all three with a **Zero-Trust Server-Brokered Hybrid Architecture**:

```text
┌────────────────────────────────────────────────────────────────────────────┐
│  Browser (/admin — Admin / Workspace Owner OR Editor)                      │
│  • Zero Google credentials or OAuth popups ever touch the browser          │
│  • Authenticates exclusively with Firebase ID Token (JWT)                  │
│  • <=20 MB: Direct multipart upload to /api/drive-upload                   │
│  • >20 MB (up to 2 GB): Direct-to-Google Resumable Upload Session URI      │
└───────────────────────────────┬────────────────────────────────────────────┘
                                │ Authorization: Bearer <Firebase JWT>
                                ▼
┌────────────────────────────────────────────────────────────────────────────┐
│  Cloudflare Pages Edge Broker (/api/drive-upload)                          │
│  1. Cryptographically verifies Firebase JWT & Firestore role (backend-auth)│
│  2. Enforces Role -> Slot -> Folder allowlist, MIME, extension & size caps │
│  3. Mints short-lived RS256 OAuth2 token from FIREBASE_SERVICE_ACCOUNT_JSON│
│  4. Logs immutable audit entry to Firestore (upload_audit_logs)            │
└──────────────┬───────────────────────────────────────┬─────────────────────┘
               │                                       │
               ▼ (ALWAYS — 100% PRIVATE)               ▼ (ONLY Approved Public)
┌─────────────────────────────────────────┐ ┌────────────────────────────────┐
│ Google Workspace Shared Drive           │ │ Cloudflare R2 (MEDIA_BUCKET)   │
│ (Private Master Filing Cabinet)         │ │ (Public Global Streaming CDN)  │
│ • Never sets "anyone with link"         │ │ • 10 GB free tier, $0 egress   │
│ • Human-readable 01_..07_ folder tree   │ │ • Native HTTP 206 Range seeks  │
│ • Editor files quarantined in           │ │ • Never stores private docs or │
│   Pending_Review/ until Owner approves  │ │   unapproved Editor drafts     │
└─────────────────────────────────────────┘ └──────────────┬─────────────────┘
                                                           │
                                                           ▼
                                            ┌────────────────────────────────┐
                                            │ /api/media?r2=... (or ?id=...) │
                                            │ • Serves R2 or verified Drive  │
                                            │ • Full HTTP 206 Range seeking  │
                                            │ • Fail-closed 403 on private   │
                                            │   folders & pending drafts     │
                                            └────────────────────────────────┘
```

### Core Guarantees
1. **Google Workspace Drive stays 100% Private:** Foundation never grants `role: 'reader', type: 'anyone'` on any Drive file or folder.
2. **Zero Expiring Static Tokens:** Server-side Drive OAuth2 tokens are minted on the fly using RS256 Web Crypto (`utils/firebase-admin-edge.js`) from your `FIREBASE_SERVICE_ACCOUNT_JSON` (or dedicated `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`) and cached per scope.
3. **Fast Cached Folder Resolution:** Folder IDs are cached in edge memory so uploads do not repeat 8–12 sequential folder search calls.
4. **Full-Speed Large Media Uploads:** Files over `20 MB` automatically switch to Google Drive's **Resumable Upload Protocol** (`uploadType=resumable`). The Edge broker validates permissions and returns a single-file, short-lived Google upload URI so gigabyte-scale Podcasts and Radio Shows stream directly from the browser to Google without hitting Cloudflare Worker body limits and without exposing any credentials.
5. **Graceful Degradation Without R2:** If `MEDIA_BUCKET` is not bound on a deployment, `/api/media?id=<driveFileId>` seamlessly streams approved public files from your private Shared Drive with HTTP `Range` passthrough and edge caching. Binding R2 unlocks zero-quota, unlimited global CDN streaming.

---

## 2. Canonical Google Workspace Directory Layout & Security Matrix

When you open your Google Workspace Shared Drive, every file uploaded from Foundation lands in a predictable, numbered folder structure:

```text
<Shared Drive Root> (e.g., Foundation Master Storage)/
├── 01_Branding_&_Site_Assets/        [Admin/Owner ONLY] Logos, favicons, hero banners, author assets
├── 02_Products_&_Inventory/          [Admin/Owner ONLY]
│   ├── Master_Inventory_Ledger.csv   [PRIVATE] Auto-synced SKU, stock qty, thresholds, prices & Stripe IDs
│   ├── Product_Images/               [Public via R2] Shop catalog & product gallery images
│   └── Digital_Downloads/            [PRIVATE] Paid deliverables served ONLY via one-time /api/download tokens
├── 03_Podcasts/                      [Admin Direct | Editor -> Pending_Review/]
│   ├── Episodes/YYYY/                [Public via R2] Published podcast audio (MP3, M4A, WAV, OGG)
│   ├── Artwork/                      [Public via R2] Show & episode cover art
│   └── Pending_Review/               [PRIVATE Quarantine] Editor submissions awaiting Owner approval
├── 04_Radio_Shows/                   [Admin Direct | Editor -> Pending_Review/]
│   ├── Shows/YYYY/                   [Public via R2] Recorded radio shows & rotation tracks
│   ├── Jingles_&_Stingers/           [Public via R2] Station bumpers & promos
│   ├── Artwork/                      [Public via R2] Radio show cover art
│   └── Pending_Review/               [PRIVATE Quarantine] Editor submissions awaiting Owner approval
├── 05_Content_&_Media/               [Admin Direct | Editor -> Pending_Review/]
│   ├── Blog_&_Pages/YYYY/            [Public via R2] Article & custom page media
│   ├── Videos/YYYY/                  [Public via R2] Video portal VOD assets
│   ├── Events/YYYY/                  [Public via R2] Event flyers & promo assets
│   ├── Courses_H5P/<course>/<lesson>/[Admin ONLY] Interactive course archives
│   ├── AI_Generated/YYYY/            [Admin/System] Imagen AI generated assets
│   └── Pending_Review/               [PRIVATE Quarantine] Editor submissions awaiting Owner approval
├── 06_Operations_&_Logs/             [Admin/System ONLY — STRICTLY PRIVATE]
│   ├── Communication_Logs/YYYY/MM/   Twilio SMS & Voice AI transcripts
│   ├── Reports/YYYY/MM/              Financial & Spark AI COO reports
│   ├── Backups/                      Site state JSON snapshots
│   └── VAs/                          Virtual Assistant onboarding & logs
└── 07_Corporate_Binder/              [Admin/Owner ONLY — STRICTLY PRIVATE]
    ├── Articles_&_EIN/               Articles of Organization, Operating Agreements, EIN letters
    └── Receipts_&_Expenses/YYYY/     Accounting receipts & expense documentation
```

### Complete Server-Enforced Upload Slot Policy (`utils/drive-storage-edge.js`)

| Upload Slot | Admin/Owner Path | Editor Behavior | Privacy / R2 Mirror | Allowed MIME Prefixes | Max Size |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `site_logo`, `site_favicon`, `site_branding` | `01_Branding_&_Site_Assets/` | **403 Blocked** | Public R2 | `image/*` (`video/*` for branding) | 5–100 MB |
| `product_image` | `02_Products_&_Inventory/Product_Images/` | **403 Blocked** | Public R2 | `image/*` | 25 MB |
| `product_digital` | `02_Products_&_Inventory/Digital_Downloads/` | **403 Blocked** | **Private (No R2)** | PDF, ZIP, audio, video, image, epub | 2 GB |
| `inventory_ledger` | `02_Products_&_Inventory/Master_Inventory_Ledger.csv` | **403 Blocked** | **Private (No R2)** | `text/csv`, `application/json` | 25 MB |
| `podcast_episode` | `03_Podcasts/Episodes/YYYY/` | **Quarantined** → `03_Podcasts/Pending_Review/YYYY/` | Public R2 once approved | `audio/*`, `video/mp4`, `video/webm` | 1 GB |
| `podcast_artwork` | `03_Podcasts/Artwork/` | **Quarantined** → `03_Podcasts/Pending_Review/Artwork/` | Public R2 once approved | `image/*` | 15 MB |
| `radio_show` | `04_Radio_Shows/Shows/YYYY/` | **Quarantined** → `04_Radio_Shows/Pending_Review/YYYY/` | Public R2 once approved | `audio/*` | 1 GB |
| `radio_jingle` | `04_Radio_Shows/Jingles_&_Stingers/` | **Quarantined** → `04_Radio_Shows/Pending_Review/` | Public R2 once approved | `audio/*` | 100 MB |
| `radio_artwork` | `04_Radio_Shows/Artwork/` | **Quarantined** → `04_Radio_Shows/Pending_Review/Artwork/` | Public R2 once approved | `image/*` | 15 MB |
| `cms_media` | `05_Content_&_Media/Blog_&_Pages/YYYY/` | **Quarantined** → `05_Content_&_Media/Pending_Review/YYYY/` | Public R2 once approved | `image/*`, `audio/*`, `video/*`, PDF | 500 MB |
| `video_media` | `05_Content_&_Media/Videos/YYYY/` | **Quarantined** → `05_Content_&_Media/Pending_Review/YYYY/` | Public R2 once approved | `video/*`, `image/*` | 2 GB |
| `event_media` | `05_Content_&_Media/Events/YYYY/` | **Quarantined** → `05_Content_&_Media/Pending_Review/YYYY/` | Public R2 once approved | `image/*`, `video/*`, PDF | 200 MB |
| `course_h5p` | `05_Content_&_Media/Courses_H5P/<course>/<lesson>/` | **403 Blocked** | Public R2 | ZIP, PDF, media | 500 MB |
| `ai_generated` | `05_Content_&_Media/AI_Generated/YYYY/` | **403 Blocked** | Public R2 | `image/*`, `audio/*`, `video/*` | 100 MB |
| `comms_log`, `report`, `backup`, `va_files` | `06_Operations_&_Logs/...` | **403 Blocked** | **Private (No R2)** | Text, JSON, PDF, images | 25–200 MB |
| `corporate_binder`, `expense_receipt` | `07_Corporate_Binder/...` | **403 Blocked** | **Private (No R2)** | PDF, images, text, JSON | 25–50 MB |

**Additional Hard Guardrails:**
- **Blocked Extensions (even for Admins):** `.exe`, `.dll`, `.bat`, `.cmd`, `.sh`, `.ps1`, `.vbs`, `.msi`, `.php`, `.jsp`, `.asp`, `.aspx`, `.py`, `.rb`, `.jar`, `.html`, `.htm`, `.js`, `.mjs`, `.cjs`, `.svgz` are rejected with `HTTP 400`.
- **Editors cannot approve, reject, bootstrap folders, sync inventory, or delete/overwrite files:** `PATCH /api/drive-upload`, `GET ?action=bootstrap_folders`, `GET ?action=list_pending`, and `POST action=sync_inventory` all enforce `allowEditor: false` (`HTTP 403`).

---

## 3. Complete Step-by-Step Manual Setup Guide (From Scratch)

Follow Phases **A through F** in order to stand up this entire architecture manually on a brand-new Foundation site.

### Prerequisites
- A **Google Workspace** account (Business Standard, Business Plus, or Enterprise — required for Google Workspace Shared Drives; see the note in Phase B if using Business Starter).
- A **Firebase / Google Cloud** project with **Cloud Firestore** and **Firebase Authentication** enabled.
- A **Cloudflare** account hosting your Foundation repository on **Cloudflare Pages**.
- Node.js `>= 18` installed locally if using `npx wrangler` CLI commands.

---

### Phase A — Enable Google Drive API & Generate Service Account JSON

1. **Open Google Cloud Console:**
   - Go to [https://console.cloud.google.com/](https://console.cloud.google.com/) and select your Firebase project (e.g. `my-foundation-project`).
2. **Enable the Google Drive API:**
   - Navigate to **APIs & Services → Library**.
   - Search for **Google Drive API** (`drive.googleapis.com`) and click **Enable**.
   - Confirm **Cloud Firestore API** is also enabled.
3. **Generate the Firebase Admin SDK Service Account Key:**
   - Open [Firebase Console](https://console.firebase.google.com/) → select your project → **Project Settings (gear icon) → Service accounts**.
   - Under **Firebase Admin SDK**, click **Generate new private key** → confirm **Generate key**.
   - A `.json` file downloads to your computer (containing `project_id`, `client_email`, `private_key`, etc.).
4. **Copy the `client_email`:**
   - Open the downloaded JSON file locally and note the `"client_email"` value, e.g.:
     ```text
     firebase-adminsdk-fbsvc@my-foundation-project.iam.gserviceaccount.com
     ```
   - **SECURITY RULE:** Never commit this JSON file to Git, never paste it into `wrangler.json`, and never paste it into browser forms or Firestore. Once bound as a Cloudflare Encrypted Secret in Phase D, delete the local download or move it to your password manager.

*(Optional: If you prefer separate credentials for Firestore vs. Drive, create a second GCP Service Account under **IAM & Admin → Service Accounts**, generate its JSON key, and bind it to `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`. Otherwise, `FIREBASE_SERVICE_ACCOUNT_JSON` handles both Firestore and Drive automatically.)*

---

### Phase B — Create & Scope the Google Workspace Shared Drive

1. Sign into [Google Drive](https://drive.google.com/) using your **Google Workspace Owner** account (e.g., `admin@yourdomain.com`).
2. In the left sidebar, click **Shared drives** → **+ New**.
3. Name it clearly for your site (for example, `Foundation Master Storage` or `<Company> - <Site> Master`) and click **Create**.
4. Open the new Shared Drive and copy its **Shared Drive ID** from your browser address bar:
   ```text
   https://drive.google.com/drive/folders/0AFyWO0Ep8VftUk9PVA
                                          ^^^^^^^^^^^^^^^^^^^
                                          GOOGLE_SHARED_DRIVE_ID
   ```
5. **Grant Least-Privilege Access to the Service Account:**
   - Inside the Shared Drive, click the drive name at the top → **Manage members**.
   - Paste your Service Account `client_email` (from Phase A, Step 4).
   - Set the role dropdown strictly to **Content Manager** (`fileOrganizer` in Drive API).
     > **Why Content Manager and NOT Manager?**
     > **Content Manager** lets Foundation create folders, upload files, move approved drafts out of `Pending_Review/`, and trash rejected uploads — while **preventing** the Service Account from deleting the Shared Drive, changing Shared Drive settings, or adding/removing Workspace members. Even if your server were ever compromised, the Workspace Owner retains total sovereignty.
   - Uncheck **Notify people** (service accounts don't have inboxes) and click **Share**.

> **What if your Workspace plan is Business Starter (no Shared Drives)?**
> Google Cloud Service Accounts have `0 GB` of personal My Drive quota and cannot upload into a standard My Drive folder without either a **Shared Drive** OR **Workspace Domain-Wide Delegation (DWD)**. If you do not have Shared Drives:
> 1. In Google Cloud IAM → Service Accounts → your service account → copy its **Unique ID (OAuth 2 Client ID)**.
> 2. In **Google Workspace Admin Console (`admin.google.com`) → Security → Access and data control → API controls → Domain-wide Delegation → Add new**, enter that Client ID with scope `https://www.googleapis.com/auth/drive`.
> 3. Create a root folder in your Workspace Owner's My Drive, copy its folder ID into `GOOGLE_DRIVE_ROOT_FOLDER_ID`, and bind `GOOGLE_WORKSPACE_IMPERSONATE_EMAIL` to your Workspace Owner email (e.g. `admin@yourdomain.com`).

---

### Phase C — Enable Cloudflare R2 & Declare `MEDIA_BUCKET` in `wrangler.json`

1. **Enable R2 Object Storage:**
   - Sign into the [Cloudflare Dashboard](https://dash.cloudflare.com/) → select your account → **R2 Object Storage**.
   - Click **Enable R2** (includes **10 GB/month free storage** and **$0 egress bandwidth fees forever**).
2. **Create the Public Media Bucket:**
   - Click **Create bucket**, enter name **`foundation-media`** (or `<your-site>-media`), keep **Standard** storage class, and click **Create bucket**.
   - *(CLI equivalent: `npx wrangler r2 bucket create foundation-media`)*
3. **Declare the R2 Binding in `wrangler.json` (CRITICAL CLOUDFLARE PAGES RULE):**
   - Open [`wrangler.json`](../wrangler.json) at the root of your Foundation repo and add **only** the `r2_buckets` array:
     ```json
     {
       "name": "foundation",
       "pages_build_output_dir": "./",
       "compatibility_date": "2026-01-01",
       "r2_buckets": [
         {
           "binding": "MEDIA_BUCKET",
           "bucket_name": "foundation-media"
         }
       ]
     }
     ```
   - **CRITICAL WARNING — NEVER ADD `"vars"` TO `wrangler.json`!**
     - When a `wrangler.json` file exists in a Cloudflare Pages repo, Cloudflare Pages reads resource bindings (`r2_buckets`, `kv_namespaces`, `d1_databases`) from `wrangler.json` on every Git push (overwriting Dashboard-only R2 bindings).
     - However, as long as `"vars"` is **omitted** from `wrangler.json`, all encrypted secrets (`secret_text`) bound via Wrangler CLI or Cloudflare Dashboard **persist intact across every Git push**.
4. *(Optional — Custom CDN Domain for R2):*
   - In **Cloudflare Dashboard → R2 → `foundation-media` → Settings → Public access → Custom Domains**, connect a subdomain such as `media.yourdomain.com`.
   - Bind `R2_PUBLIC_BASE_URL` = `https://media.yourdomain.com` as a Cloudflare Pages secret in Phase D. If omitted, Foundation automatically serves R2 assets cleanly through `/api/media?r2=...` on your main domain with full HTTP `Range` (`206`) support.

---

### Phase D — Bind Encrypted Secrets on Cloudflare Pages

You can bind secrets either in **Cloudflare Dashboard → Workers & Pages → `<project>` → Settings → Variables and Secrets → Add (Type: Secret)** OR via the **Wrangler CLI**:

#### Option 1: Cloudflare Dashboard (No CLI Needed)
Add each secret below under **Production** (and **Preview** if desired) with **Type = Secret (Encrypted)**:

| Secret Name | Required? | Value / Notes |
| :--- | :--- | :--- |
| `FIREBASE_PROJECT_ID` | **Required** | Your Firebase project ID (e.g. `my-foundation-project`) |
| `FIREBASE_API_KEY` | **Required** | Firebase Web API key (`AIzaSy...`) |
| `FIREBASE_APP_ID` | **Required** | Firebase Web App ID (`1:...:web:...`) |
| `FIREBASE_AUTH_DOMAIN` | **Required** | `<project-id>.firebaseapp.com` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | **Required** | Full contents of the Service Account JSON key from Phase A (minify to 1 line if pasting into CLI) |
| `GOOGLE_SHARED_DRIVE_ID` | **Required** | Shared Drive ID from Phase B (e.g. `0AFyWO0Ep8VftUk9PVA`) |
| `GOOGLE_DRIVE_ROOT_FOLDER_ID` | **Recommended** | Set to the **same ID** as `GOOGLE_SHARED_DRIVE_ID` so `01_`–`07_` appear cleanly at the root of the Shared Drive without an extra wrapper folder |
| `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` | Optional | Only if using a separate GCP Service Account specifically for Drive |
| `GOOGLE_WORKSPACE_IMPERSONATE_EMAIL` | Optional | Only for Domain-Wide Delegation on Workspace plans without Shared Drives |
| `R2_PUBLIC_BASE_URL` | Optional | Custom R2 CDN origin (e.g. `https://media.yourdomain.com`) |

#### Option 2: Wrangler CLI (Bash / PowerShell)

```bash
# 1. Authenticate Wrangler once
npx wrangler login

# 2. Bind standard secrets (prompts securely for each value)
npx wrangler pages secret put FIREBASE_PROJECT_ID --project-name foundation
npx wrangler pages secret put FIREBASE_API_KEY --project-name foundation
npx wrangler pages secret put FIREBASE_APP_ID --project-name foundation
npx wrangler pages secret put FIREBASE_AUTH_DOMAIN --project-name foundation
npx wrangler pages secret put GOOGLE_SHARED_DRIVE_ID --project-name foundation
npx wrangler pages secret put GOOGLE_DRIVE_ROOT_FOLDER_ID --project-name foundation
```

To bind `FIREBASE_SERVICE_ACCOUNT_JSON` cleanly as minified single-line JSON:

```bash
# macOS / Linux (Bash)
node -e "process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync('service-account.json','utf8'))))" \
  | npx wrangler pages secret put FIREBASE_SERVICE_ACCOUNT_JSON --project-name foundation
```

```powershell
# Windows PowerShell
$minified = (Get-Content -Raw '.\service-account.json' | ConvertFrom-Json | ConvertTo-Json -Compress)
$minified | npx wrangler pages secret put FIREBASE_SERVICE_ACCOUNT_JSON --project-name foundation
```

> **Remember:** Cloudflare Pages secrets take effect on the **next deployment**. After binding new secrets, either push your `wrangler.json` commit to Git or click **Retry deployment** on your latest Production deployment in the Cloudflare Dashboard.

---

### Phase E — Deploy Hardened Firestore Security Rules

Foundation tracks every uploaded file in `media_assets/{driveFileId}` and logs every upload/approval/rejection in `upload_audit_logs/{logId}`. Direct browser access to these collections must be locked down using [`firestore.rules`](../firestore.rules):

- **`media_assets/{assetId}`:** Public reads allowed **only** when `status == 'published' && isPrivate == false`. Admins can read/write all records; Editors can read their own drafts (`uploadedByUid == request.auth.uid`).
- **`upload_audit_logs/{logId}`:** Strict Admin/Owner read & write only.

**Option 1 — Firebase Console (30 seconds):**
1. Open [Firebase Console](https://console.firebase.google.com/) → your project → **Firestore Database → Rules**.
2. Paste the entire contents of [`firestore.rules`](../firestore.rules) from the repository root.
3. Click **Publish**.

**Option 2 — Firebase CLI:**
```bash
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project <your-firebase-project-id>
```

---

### Phase F — Run Live Verification & Bootstrap the `01_`–`07_` Folders

#### 1. Verify the Live Edge Diagnostics (No Auth Needed — Never Leaks Secrets)

```bash
# Bash / curl
curl -s -X POST https://<your-site>.pages.dev/api/complete-setup \
  -H "Content-Type: application/json" \
  -d '{"action":"test_connection","provider":"workspace"}'
```

```powershell
# Windows PowerShell
$body = @{ action = 'test_connection'; provider = 'workspace' } | ConvertTo-Json
Invoke-RestMethod -Uri 'https://<your-site>.pages.dev/api/complete-setup' `
  -Method POST -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 5
```

**Expected Output (All 4 Checks `pass: true`):**
```json
{
  "ok": true,
  "provider": "workspace",
  "source": "env",
  "checks": [
    { "label": "Service Account Drive OAuth2 Token", "pass": true },
    { "label": "Google Workspace Shared Drive ID", "pass": true },
    { "label": "Cloudflare R2 Public Media CDN (MEDIA_BUCKET)", "pass": true, "optional": true },
    { "label": "Google Workspace Shared Drive Live Reachable (HTTP 200)", "pass": true }
  ],
  "message": "Connection verified (loaded from server .dev.vars / env)."
}
```

#### 2. Verify Fail-Closed Security Endpoints
- `GET https://<your-site>.pages.dev/api/drive-upload?action=status` (without auth header) → MUST return **`401 Unauthorized`**.
- `GET https://<your-site>.pages.dev/api/media?r2=07_Corporate_Binder/test.pdf` → MUST return **`403 Forbidden`**.
- `GET https://<your-site>.pages.dev/api/media?id=nonexistent123` → MUST return **`403 Forbidden`**.

#### 3. Initialize the Workspace Folder Tree from `/admin`
1. Sign into `https://<your-site>.pages.dev/admin` as an **Admin / Workspace Owner**.
2. Open the **Media & Radio** tab.
3. Verify the top status bar reads:
   - **Workspace Drive:** `🟢 Connected (<Shared Drive Name>)`
   - **Public Streaming:** `⚡ Cloudflare R2 CDN Active`
4. Click **📁 Initialize Workspace Folders (01–07)**.
5. Open your Shared Drive in Google Workspace — you will immediately see all 7 numbered top-level folders and all 22 subfolders cleanly organized.

#### 4. Automated 1-Command Verification Across All 18 Content Types (Bundled Sample Media Pack)
Foundation ships a portable sample media pack in [`assets/sample-media/`](../assets/sample-media/README.md) (`~3 MB` total covering every slot `01_`–`07_`) plus a CLI verifier (`scripts/verify-sample-media.mjs`) so any cloned deployment can test end-to-end Workspace Drive uploads, Cloudflare R2 `HTTP 206` streaming, private `HTTP 403` isolation, and `Master_Inventory_Ledger.csv` sync in one command:

```bash
# Bash / macOS / Linux
FOUNDATION_URL="https://<your-site>.pages.dev" ADMIN_TOKEN="<your-admin-token>" npm run verify:storage
```

```powershell
# Windows PowerShell
$env:FOUNDATION_URL = "https://<your-site>.pages.dev"
$env:ADMIN_TOKEN = "<your-admin-token>"
npm run verify:storage
```

---

## 4. Day-to-Day Operations Playbook

### A. Products, Private Digital Downloads & Master Inventory Ledger
1. Open `/admin` → **Products & Services** (Admin-only tab — blocked for Editors).
2. **Product Image:** Select an image and click **☁️ Upload Image** → stored privately in `02_Products_&_Inventory/Product_Images/`, mirrored to R2, and populates the public `/api/media?r2=...` URL automatically.
3. **Private Digital Deliverable:** Select a PDF/ZIP/Audio/Video file and click **🔒 Upload Private Deliverable** → stored strictly privately in `02_Products_&_Inventory/Digital_Downloads/` (**never mirrored to R2**). When a customer purchases the product via Stripe, `/api/download` redeems a one-time atomic Firestore token and streams the private file directly from Workspace Drive.
4. **Inventory Tracking & CSV Sync:** Fill in **SKU**, **Stock Quantity**, **Low-Stock Threshold**, and check **Track Stock Levels**. Every time you create/update a product — or click **📊 Sync Inventory Ledger to Google Drive** — Foundation generates an RFC-4180 CSV (`Master_Inventory_Ledger.csv`) and updates it in-place inside `02_Products_&_Inventory/` so you can open or analyze live stock straight in Google Sheets.

### B. Radio Shows & Podcasts (Large Audio Uploads + Real Range Streaming)
1. Open `/admin` → **Media & Radio** → **Upload Radio Show or Podcast Episode**.
2. Choose **Radio Show** (`04_Radio_Shows/Shows/YYYY/`) or **Podcast Episode** (`03_Podcasts/Episodes/YYYY/`).
3. Attach your audio file (MP3, M4A, WAV, OGG) and optional cover artwork.
   - Files `<= 20 MB` upload in a single fast multipart call.
   - Files `> 20 MB` (up to `1 GB`) automatically stream via a server-minted **Google Drive Resumable Upload Session** with live percentage progress.
4. Check **Queue in Live Web Radio Rotation** to include the episode in the global sticky `<radio-stream-player>`, while Podcast episodes also populate `/podcast` with the real HTML5 `<audio>` player supporting instant scrubbing (`HTTP 206 Partial Content`).

### C. Editor Quarantine & Workspace Owner Approval Workflow
1. When a user with role **`editor`** signs in at `/admin`:
   - Restricted tabs (`site`, `business`, `config`, `products`, `finances`, `plugins`, `spark`, `vas`, `users`, `security`, `seo`) are blocked both in the UI and on the server.
   - When the Editor uploads a Podcast, Radio Show, or CMS media file, `/api/drive-upload` automatically routes the file into **`Pending_Review/`** inside Workspace Drive, assigns `status: 'pending_review'`, **skips R2 mirroring**, and saves the linked content record as `visibility: 'draft'`.
   - Public visitors on `/podcast`, `/videos`, and `<radio-stream-player>` cannot see or stream the draft.
2. When the **Workspace Owner / Admin** signs in at `/admin` → **Media & Radio**:
   - The **🛡️ Pending Editor Uploads (Owner Approval Queue)** lists every awaiting file with uploader email, slot, quarantine path, and an **Inspect in Drive ↗** link.
   - Clicking **✅ Approve & Publish** atomically:
     1. Moves the file in Google Workspace Drive from `Pending_Review/` into its live canonical folder (`03_Podcasts/Episodes/YYYY/`, `04_Radio_Shows/Shows/YYYY/`, etc.).
     2. Mirrors the approved file into Cloudflare R2 `MEDIA_BUCKET`.
     3. Updates Firestore `media_assets/{id}` and the linked `content/{contentId}` record to `status: 'published'` with the live R2 streaming URL.
   - Clicking **✖ Reject** moves the file to Google Workspace Drive Trash (reversible by the Owner) and marks the record `status: 'rejected'`.

---

## 5. Troubleshooting Reference

| Symptom / Error | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| `Google Workspace Shared Drive Live Reachable (HTTP 404)` | Google Drive API is enabled, **but** the Service Account is not yet a member of the Shared Drive. | Open your Shared Drive → **Manage members** → add your Service Account `client_email` as **Content Manager**. |
| `Google Workspace Shared Drive Live Reachable (HTTP 403)` | Either Google Drive API is not enabled on the GCP project, or the Shared Drive ID is wrong. | Enable **Google Drive API** at `console.cloud.google.com/apis/library/drive.googleapis.com` for your Firebase project and verify `GOOGLE_SHARED_DRIVE_ID`. |
| `Service Account Drive OAuth2 Token: false` | `FIREBASE_SERVICE_ACCOUNT_JSON` is missing or malformed (e.g. broken newlines in `private_key`). | Re-bind `FIREBASE_SERVICE_ACCOUNT_JSON` using minified valid JSON (see Phase D CLI one-liner) and trigger a new Pages deployment. |
| `Cloudflare R2 Public Media CDN (MEDIA_BUCKET): false` after Git push | `r2_buckets` was added only in the Cloudflare Dashboard, and `wrangler.json` overwrote bindings on deploy. | Declare `r2_buckets: [{ "binding": "MEDIA_BUCKET", "bucket_name": "foundation-media" }]` inside `wrangler.json` (while keeping `"vars"` omitted!) and push to Git. |
| `HTTP 403` when playing `/api/media?id=...` | File is either in a private slot (`corporate_binder`, `product_digital`) OR is an Editor upload still in `pending_review`. | Approve the file in `/admin` → **Media & Radio → Pending Editor Uploads**, or use `/api/download` with a valid purchase token for private digital deliverables. |
| `HTTP 403` when an Editor tries to upload Logo / Product / Receipt | Intentional Zero-Trust RBAC enforcement. | Only the Workspace Owner / Admin (`role: 'admin'`) can upload to Branding (`01_`), Products/Inventory (`02_`), Operations (`06_`), and Corporate Binder (`07_`). |
| Admin UI shows old uploader after deploying changes | Browser Service Worker still serving previous cache version. | Bump `CACHE_NAME` in `sw.js` (e.g. `foundation-prod-v12`), deploy, and hard-refresh (`Ctrl+Shift+R`). |
| Local dev (`npm run dev`) cannot reach R2 or Drive | Missing `.dev.vars` keys locally. | Copy `.dev.vars.example` to `.dev.vars` (gitignored) and populate `FIREBASE_SERVICE_ACCOUNT_JSON` and `GOOGLE_SHARED_DRIVE_ID`. |
