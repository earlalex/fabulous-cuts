# Fabulous Cuts Scottsdale — Owner Setup & Account Creation Guide

Welcome to your **100% client-owned** website & digital command center, built by **Black Sage LLC** (`blacksage.one`).

> **Your Security Guarantee:** You own **100%** of your website, domain, hosting, customer data, and payment accounts. Zero Black Sage agency keys are shared with your site, and you **never** need to email passwords or private keys to anyone.

---

## Step 1 — Accounts Checklist (~15 Minutes, All Free or Pay-As-You-Go)

Create or sign in to each account below using **`contact@thefabulousexperience.com`** (you will paste your own keys straight into **Foundation Studio's Guided Setup Wizard** in Step 2 — never email them):

| # | Service | What It Powers | Cost | Direct Link |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Cloudflare** | Live website hosting, fast global CDN & free SSL | Free | [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up) |
| 2 | **GitHub** | Your own website code fork (`development`, `staging`, `prod` branches) | Free | [github.com/signup](https://github.com/signup) |
| 3 | **Google Workspace** | Barber booking calendars, Google Drive catalog & CRM | *Already active on `thefabulousexperience.com`!* | [Google Workspace](https://sharegoogleworkspace.advocate.impact.com/mzbaTkgu) |
| 4 | **Firebase** | Secure `/admin` login & live website database | Free (Spark Plan) | [console.firebase.google.com](https://console.firebase.google.com/) |
| 5 | **Stripe** | Grooming store, Friday Comedy tickets & 9-TV ad payments | Standard Stripe fees | [dashboard.stripe.com/register](https://dashboard.stripe.com/register) |
| 6 | **Resend** | Automated chair booking confirmations & customer receipts | Free (3,000 emails/mo) | [resend.com/signup](https://resend.com/signup) |
| 7 | **Google AI Studio** *(Optional)* | Live **Fabulous Cuts Concierge** AI chat & voice assistant | Free tier | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |
| 8 | **Yodeck · Printful · NameSilo** *(Optional)* | 9 in-shop HD TVs, Print-on-Demand merch, or domains | Varies | [Yodeck](https://www.yodeck.com/) · [Printful](https://www.printful.com/a/16100060:fd04698b77b7ddd1794194a28560c43b) · [NameSilo](https://www.namesilo.com/?rid=6ceee89tg) |

### Quick Step-by-Step Key Locations (Also Built Right Into Foundation Studio!)
- **Cloudflare:** Sign in → copy your **Account ID** (right sidebar) → go to [Profile → API Tokens](https://dash.cloudflare.com/profile/api-tokens) → **Create Custom Token** with `Account · Cloudflare Pages · Edit`. *(During initial launch, also invite `contact@blacksage.one` under **Manage Account → Members** as a temporary Admin so Black Sage can port your site & bind your domain cleanly; remove access anytime after launch.)*
- **GitHub (Fork + 3-Tier Branches):** Sign in to GitHub → visit [github.com/earlalex/fabulous-cuts](https://github.com/earlalex/fabulous-cuts) → click **Fork** → **uncheck *"Copy the `main` branch only"*** so `development`, `staging`, `prod`, and `main` all come over → click **Create fork**. *(See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full 3-tier promotion flow.)*
- **Firebase:** Create a project → enable **Authentication (Email/Password)** and **Firestore Database** → **⚙️ Project settings → General → Add Web App (`</>`)** for your 4 web keys, then **Service accounts → Generate new private key** for your Admin JSON.
- **Stripe:** Switch off Test Mode → open [API Keys](https://dashboard.stripe.com/apikeys) for `pk_live_...` and `sk_live_...`, then open [Webhooks](https://dashboard.stripe.com/webhooks) → **Add endpoint** pointing to `https://<your-domain>/api/stripe-webhook` (`checkout.session.completed`) to get `whsec_...`.
- **Resend:** Open **Domains → Add Domain** to verify `thefabulousexperience.com` in Cloudflare, then open [API Keys](https://resend.com/api-keys) to generate `re_...`.
- **Google Workspace / OAuth:** In [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials), enable **Google Drive**, **Google Sheets**, and **Google Calendar** APIs, then create an **OAuth client ID → Desktop app**.

---

## Step 2 — Install Foundation Studio (Mac · Windows · Linux)

Download the latest universal installer for your computer (zero coding or developer tools required):

- **Download Latest Release:** https://github.com/earlalex/foundation-studio-releases/releases/latest
  - **macOS (Apple Silicon M1–M4 & Intel):** Download `foundation-studio-*-mac-universal.dmg`, open it, and drag **Foundation Studio** into **Applications**.
    - *First-launch Mac tip:* Because the app is distributed directly from Black Sage rather than the Mac App Store, right-click **Foundation Studio** in Applications and click **Open → Open** (or allow it once in **System Settings → Privacy & Security → Open Anyway**).
  - **Windows:** Run `Foundation-Studio-Setup-*-win-x64.exe` (or the Portable `.exe`).
  - **Linux:** Run the `.AppImage` or install the `.deb`.

---

## Step 3 — Paste Your Activation Code & Unlock `/admin` (~5 Minutes)

1. Open **Foundation Studio** and click **`+ Paste Activation Code or Import Kit`**.
2. Paste the 1-line **`FSKIT1:...`** Activation Code sent by Black Sage LLC (contains zero agency secrets — only your site pointers).
3. Click **`✨ Site Setup Wizard`** in the left sidebar and follow Steps 1–6 (every step includes direct clickable buttons to open each dashboard and live connection testing).
4. On **Step 6**, click **`🚀 Complete Setup, Push Keys & Unlock Website Admin`**.
   - Every key stays encrypted locally inside your **macOS Keychain** (or Windows DPAPI) and syncs directly to your own **Cloudflare Pages** project.
   - Your browser **`/admin`** Command Center unlocks automatically on every Mac, Windows PC, iPhone, and iPad!

---

## Need Help?
- **Black Sage LLC Commercial Desk:** `contact@blacksage.one` · https://blacksage.one
- **Executive Concierge:** `concierge@blacksage.one`
- **Accounting & Billing:** `accounting@blacksage.one`
