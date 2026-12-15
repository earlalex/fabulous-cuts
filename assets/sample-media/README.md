# Foundation Sample Media Pack

This folder ships **17 lightweight, real, playable sample assets** (~3 MB total) covering every content slot in Foundation's Hybrid **Google Workspace Shared Drive + Cloudflare R2** pipeline (`01_Branding_&_Site_Assets` through `07_Corporate_Binder`).

Because these assets ride along with every clone or handoff of the repository, you can verify a brand-new client deployment in under 60 seconds — either manually through `/admin` uploaders or automatically via the CLI verifier.

---

## Automated 1-Command Live Connectivity Verification

After binding your Firebase Service Account, `GOOGLE_SHARED_DRIVE_ID`, `MEDIA_BUCKET`, and `ADMIN_TOKEN` on your Cloudflare Pages project (see [`docs/WORKSPACE_DRIVE_R2_SETUP.md`](../../docs/WORKSPACE_DRIVE_R2_SETUP.md)):

```bash
# Bash / macOS / Linux
FOUNDATION_URL="https://your-site.pages.dev" ADMIN_TOKEN="your-admin-token" npm run verify:storage
```

```powershell
# Windows PowerShell
$env:FOUNDATION_URL = "https://your-site.pages.dev"
$env:ADMIN_TOKEN = "your-admin-token"
npm run verify:storage
```

### What `npm run verify:storage` Tests
1. Checks `POST /api/complete-setup` (`provider: "workspace"`) for live Service Account OAuth2, Shared Drive `HTTP 200`, and R2 `MEDIA_BUCKET` binding.
2. Runs `GET /api/drive-upload?action=bootstrap_folders` to initialize the complete `01_`–`07_` numbered Workspace folder tree.
3. Uploads all **17 sample files** from `catalog.json` to their exact folders (`01_` through `07_`).
4. Verifies every **public** media file streams cleanly with **`HTTP 206 Partial Content`** byte-range support (including MP3 audio and 720p H.264 MP4 video).
5. Verifies every **private** file (`product_digital`, `report`, `backup`, `corporate_binder`, `expense_receipt`) is **never** mirrored to R2 and fails closed with **`HTTP 403`** on `/api/media`.
6. Syncs `02_Products_&_Inventory/Master_Inventory_Ledger.csv` in Google Drive and writes a local gitignored `sample-media-manifest.json` with your deployment's live URLs.
