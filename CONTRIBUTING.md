# Contributing to Foundation Framework

Thank you for contributing to **Foundation**! We want contributing to be clear, fast, and rewarding for developers of all experience levels.

---

## Non-Negotiable Architecture Rules

Before opening a PR, please keep these three foundational laws in mind:

1. **Zero-Build Browser Runtime:** Everything loaded by `index.html` and `index.js` must execute directly as native browser ES Modules (`import ... from './...'`) with no frontend build or transpilation step. (`vitest` and `wrangler` are strictly dev/test tools.)
2. **ProtectJS v3 Hardening on Core Singletons:** Core services in `core/` and `router/` are wrapped with `__Protect__(false, class ...)` from `core/protect.js` (ProtectJS v3.0.0). Preserve `__`-prefixed encapsulation, keep `this.__Interface__` contracts accurate, tag untrusted entry-point methods with `__boundary: true`, and prefer `store.select()` / `createSignal()` / `compileSchema()` for hot reactive UI and boundary validation.
3. **Zero Secret Leakage:** Never commit `.dev.vars`, `.env`, real API keys, Firebase credentials, or Stripe secrets into any file. Always run `npm run handoff:clean` if you tested locally with real keys.

---

## Local Development Setup

```bash
# 1. Fork and clone
git clone https://github.com/<your-username>/foundation.git
cd foundation

# 2. Install dev tools (vitest, jsdom, wrangler)
npm install

# 3. Run the automated test suite
npm test

# 4. (Optional) Test live Cloudflare Pages Functions locally
cp .dev.vars.example .dev.vars
npm run dev
```

---

## Common Contribution Recipes

### 1. Adding a New Public Page (SPA Route)
1. Create `pages/<name>/<name>.html` and `pages/<name>/<name>.js` exporting `init<Name>Page()`.
2. Register the route metadata in `index.js` inside `new Router({ ... })` and dispatch `init<Name>Page()` in the `pageLoaded` listener.
3. Add dynamic code-splitting import in `router/router.js` (`loadRouteModule`).
4. Add route integrity coverage in `tests/router.test.js`.

### 2. Adding a Reusable Web Component
1. Create `components/global/MyWidget.js` extending `HTMLElement` and guard registration with `if (!customElements.get('my-widget')) customElements.define('my-widget', MyWidget);`.
2. Import critically needed components in `index.js` (or lazy-load non-critical ones inside `boot()`).
3. Escape all untrusted text before injecting into HTML templates to prevent XSS.

### 3. Adding a New Data Schema
1. Define your schema in `schemas/<entity>.js` using `Type` helpers from `core/validator.js`.
2. Register it in `schemas/registry.js`.
3. Add validation tests in `tests/schemas.test.js`.

### 4. Adding a Plugin or Hook
- Use `addAction(hookName, fn, priority)` and `addFilter(hookName, fn, priority)` from `core/hooks.js`.
- Register optional built-in plugins in `core/plugins.js` (`DefaultPluginsList`).

### 5. Adding or Updating a Cloudflare Pages Function (`functions/api/`)
1. Export `onRequestGet` / `onRequestPost` from `functions/api/<endpoint>.js`.
2. Read secrets exclusively from `context.env.<KEY>` and document any new env var in `.dev.vars.example`.
3. Fail closed on missing/invalid auth or webhook signatures, sanitize headers/XML/HTML outputs, and add unit tests in `tests/vitest/backend-security.spec.js`.

---

## Pull Request Checklist

- [ ] Branch created from `main` (`feat/...`, `fix/...`, `docs/...`, or `security/...`)
- [ ] Zero frontend build tools added; runs directly in browser via native ESM
- [ ] Zero real credentials or secrets anywhere in the diff
- [ ] `npm test` (`vitest run`) passes 100%
- [ ] New/updated features include tests and documentation updates where relevant
- [ ] Tested locally via `npm run dev` with zero local 404s or uncaught console errors

---

## Security Disclosures

If you discover a security vulnerability (auth bypass, XSS, injection, webhook spoofing, Firestore rule flaw), please report it privately via GitHub Security Advisories rather than posting a public issue.

---

## Code of Conduct

All contributors agree to uphold our [Code of Conduct](./CODE_OF_CONDUCT.md).
