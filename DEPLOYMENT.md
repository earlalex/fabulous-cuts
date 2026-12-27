# 3-Tier Branch & Deployment Workflow — Fabulous Cuts Scottsdale

This repository uses the **3-Tier Client-Owned Pipeline** (`development` → `staging` → `prod`), ensuring you always review updates safely before anything touches your live production website.

| Tier | Repository | Branch | Hosting | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **1. Development** | Upstream (`earlalex/fabulous-cuts`) | `development` | Agency Preview | Active development & feature testing |
| **2. Staging** | Your Fork (`<your-github>/fabulous-cuts`) | `staging` | Cloudflare Pages Preview (`staging.*.pages.dev`) & optional GitHub Pages | Client review, QA & sign-off before go-live |
| **3. Production** | Your Fork (`<your-github>/fabulous-cuts`) | `prod` | Your Cloudflare Pages Production | Live custom domain (`thefabulousexperience.com`), client-owned hosting & keys |

*(Note: `main` stays synced with `prod` during initial transition so legacy preview links remain live without interruption.)*

---

## One-Time Client GitHub Fork Setup (~2 Minutes)

1. **Create or Sign In to GitHub:** Go to [github.com/signup](https://github.com/signup) using `contact@thefabulousexperience.com` (free personal account or free GitHub Organization, e.g. `thefabulousexperience`).
2. **Fork the Repository (Include All Branches!):**
   - Open [github.com/earlalex/fabulous-cuts](https://github.com/earlalex/fabulous-cuts) and click **Fork** (top-right).
   - **IMPORTANT:** **Uncheck** *"Copy the `main` branch only"* so **`development`**, **`staging`**, **`prod`**, and **`main`** are all copied into your fork!
   - Click **Create fork**.
3. **Optional — Invite Black Sage for Hands-Free Wiring:**
   - Inside your forked repo, go to **Settings → Collaborators → Add people** and invite **`earlalex`** (you can remove access anytime after launch).
   - This lets Black Sage configure your branch protection rules and link your fork directly to your Cloudflare Pages project (`prod` → Live Production, `staging` → Live Staging Preview).

---

## Cloudflare Pages Connection (Inside Your Cloudflare Account)

1. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Authorize GitHub and select **`<your-github>/fabulous-cuts`**.
3. Configure Build Settings:
   - **Production branch:** `prod`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Branch preview deployments:** Enabled for **`staging`** (creates a live `https://staging.<project>.pages.dev` preview URL on every push!).
4. Add `FOUNDATION_GITHUB_TOKEN` (read-only core build token provided during port) under **Settings → Variables and Secrets** for both **Production** and **Preview**.

---

## Ongoing Promotion Flow

1. Updates are developed and verified on `development`.
2. Changes are promoted `development` → `staging` on your fork for review on your live **Staging Preview URL**.
3. Once approved, `staging` is promoted → `prod` (via GitHub Pull Request or 1-click inside **Foundation Studio**), automatically deploying live to your Cloudflare Pages production domain.
