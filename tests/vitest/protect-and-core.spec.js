import { describe, it, expect, beforeEach } from 'vitest';
import { runProtectTests } from '../protect.test.js';
import { runStoreTests } from '../store.test.js';
import { runRouterTests } from '../router.test.js';
import { runWizardsTests } from '../wizards.test.js';
import { runHooksPluginsTests } from '../hooks-plugins.test.js';
import { authManager } from '../../core/auth.js';
import { configManager, sanitizePublicConfig, defaultConfig } from '../../core/config.js';
import { store } from '../../core/store.js';
import { Router } from '../../router/router.js';
import { pluginManager } from '../../core/plugins.js';
import { applyFilters } from '../../core/hooks.js';
import { themeEngine } from '../../core/theme.js';
import { canAccessAdminTab } from '../../pages/admin/admin-tabs-controller.js';
import { MasterSetupWizard } from '../../pages/admin/components/AdminSetupWizards.js';
import '../../components/global/AppFooter.js';

describe('Foundation Core — ProtectJS Hardening, Store, Router, Hooks & Setup Wizards', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="a11y-announcer"></div><main id="app" tabindex="-1"></main>';
  });

  it('passes ProtectJS enforcement suite across all core singletons', async () => {
    await expect(runProtectTests()).resolves.toBeUndefined();
  });

  it('passes Global Store immutable state & schema suite', () => {
    expect(() => runStoreTests()).not.toThrow();
  });

  it('passes SPA Router & RBAC matrix suite', async () => {
    await expect(runRouterTests()).resolves.toBeUndefined();
  });

  it('passes Setup Wizards, Sandbox Mode, & Clean-Slate Handoff suite', async () => {
    await expect(runWizardsTests()).resolves.toBeUndefined();
  });

  it('passes Hooks & Plugin Manager suite', async () => {
    await expect(runHooksPluginsTests()).resolves.toBeUndefined();
  });

  it('allows AuthManager.activateDevBypass() on localhost and populates protected session', () => {
    const user = authManager.activateDevBypass({ email: 'localdev@localhost.test' });
    expect(user.isAdmin).toBe(true);
    expect(user.role).toBe('admin');
    expect(authManager.isDevBypassActive()).toBe(true);
    expect(authManager.isAdminAuthenticated()).toBe(true);
    expect(() => authManager.__devBypassActive).toThrow(ReferenceError);
  });

  it('strips all server secrets before persisting public config (Zero-Secret Guard)', async () => {
    configManager.disableSandboxMode();
    await configManager.saveSetupCredentials({
      siteTitle: 'Safe Brand',
      firebase: { apiKey: 'AIzaSyPublicWebKey123', projectId: 'safe-proj' },
      stripe: { publishableKey: 'pk_live_public_123', secretKey: 'sk_live_LEAK_ME', webhookSecret: 'whsec_LEAK_ME' },
      aiConfig: { geminiApiKey: 'AQ.LEAK_ME', openaiApiKey: 'sk-LEAK_ME', preferredProvider: 'gemini' },
      google: { clientId: '123.apps.googleusercontent.com', clientSecret: 'GOCSPX-LEAK_ME' },
      wise: { apiKey: 'wise-LEAK_ME', profileId: '113636894' },
      virustotal: { apiKey: 'vt-LEAK_ME' },
      chatbot: { twilioAuthToken: 'tw-LEAK_ME', telnyxApiKey: 'KEY_LEAK_ME', twilioPhoneNumber: '+15551234567' }
    });

    const stored = JSON.parse(localStorage.getItem('foundation_config') || '{}');
    expect(stored.siteTitle).toBe('Safe Brand');
    expect(stored.firebase.projectId).toBe('safe-proj');
    expect(stored.stripe.publishableKey).toBe('pk_live_public_123');
    expect(stored.stripe.secretKey).toBe('');
    expect(stored.stripe.webhookSecret).toBe('');
    expect(stored.aiConfig.geminiApiKey).toBe('');
    expect(stored.aiConfig.openaiApiKey).toBe('');
    expect(stored.google.clientSecret).toBe('');
    expect(stored.wise.apiKey).toBe('');
    expect(stored.virustotal.apiKey).toBe('');
    expect(stored.chatbot.twilioAuthToken).toBe('');
    expect(stored.chatbot.telnyxApiKey).toBe('');
    expect(JSON.stringify(stored)).not.toContain('LEAK_ME');

    await configManager.prepareCleanHandoff();
  });

  it('MasterSetupWizard guides Cloudflare Encrypted Secrets and verifies live server health without sending secrets', async () => {
    const origFetch = globalThis.fetch;
    let capturedBody = null;
    globalThis.fetch = async (url, opts) => {
      if (url === '/api/complete-setup') {
        capturedBody = JSON.parse(opts.body);
        expect(capturedBody.action).toBe('test_connection');
        expect(capturedBody.provider).toBe('all');
        return new Response(
          JSON.stringify({
            ok: true,
            provider: 'all',
            message: 'All Cloudflare encrypted secrets verified.',
            results: {
              firebase: { ok: true, message: 'Firestore 200 OK' },
              ai: { ok: true, message: 'Gemini 3.5 Flash OK' },
              payments: { ok: true, message: 'Stripe Live OK' }
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 200 });
    };

    try {
      const wizard = new MasterSetupWizard();
      document.body.appendChild(wizard);
      wizard.currentMode = 'B';
      wizard.config.features.shop = false;
      wizard.config.features.telephony = false;
      wizard.traditionalStep = 4;
      wizard.renderTraditionalStep();

      // Dynamic Wrangler CLI omits Stripe & Twilio when shop/telephony are toggled OFF
      const { cliScript } = wizard.getRequiredCloudflareSecrets();
      expect(cliScript).toContain('npx wrangler pages secret put FIREBASE_SERVICE_ACCOUNT_JSON');
      expect(cliScript).not.toContain('TWILIO_API_KEY_SECRET');

      const res = await wizard.testStepConnection('all');
      expect(res.ok).toBe(true);
      expect(capturedBody.credentials.stripeSecretKey).toBeUndefined();
      expect(capturedBody.credentials.geminiApiKey).toBeUndefined();
      const statusBox = wizard.querySelector('#wizard-conn-status');
      expect(statusBox.textContent).toContain('Cloudflare Secrets Verified');
      wizard.remove();
    } finally {
      globalThis.fetch = origFetch;
      await configManager.prepareCleanHandoff();
    }
  });

  it('enforces on/off feature toggles across all optional routes and Admin tabs', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response('<section>Mock View</section>', { status: 200, headers: { 'Content-Type': 'text/html' } });
    const prevFeatures = { ...(configManager.current.features || defaultConfig.features) };
    try {
      configManager.current = {
        ...configManager.current,
        features: {
          ...defaultConfig.features,
          shop: false,
          events: false,
          education: false,
          podcast: false,
          docs: false,
          videoPortal: false,
          photoGallery: false,
          aiSparkAgent: false,
          vaHub: false,
          marketingWorkflows: false,
          securityScanners: false
        }
      };

      const testRouter = new Router({
        '/home': { title: 'Home', viewPath: './pages/home/home.html' },
        '/shop': { title: 'Shop', viewPath: './pages/shop/shop.html' },
        '/events': { title: 'Events', viewPath: './pages/events/events.html' },
        '/education': { title: 'Education', viewPath: './pages/education/education.html' },
        '/podcast': { title: 'Podcast', viewPath: './pages/podcast/podcast.html' },
        '/docs': { title: 'Docs', viewPath: './pages/docs/docs.html' },
        '/videos': { title: 'Videos', viewPath: './pages/videos/videos.html' },
        '/gallery': { title: 'Gallery', viewPath: './pages/gallery/gallery.html' }
      }, true);

      for (const disabledRoute of ['/shop', '/events', '/education', '/podcast', '/docs', '/videos', '/gallery']) {
        await testRouter.loadRoute(disabledRoute);
        expect(document.title).toContain('Home');
      }

      // Admin tabs for disabled modules are blocked even for admins
      for (const tab of ['products', 'events', 'spark', 'vas', 'marketing', 'security']) {
        expect(canAccessAdminTab(tab, 'admin', configManager.current.features).allowed).toBe(false);
      }
      // Core admin tabs remain accessible for admin
      expect(canAccessAdminTab('site', 'admin', configManager.current.features).allowed).toBe(true);
      expect(canAccessAdminTab('cms', 'admin', configManager.current.features).allowed).toBe(true);
    } finally {
      globalThis.fetch = origFetch;
      configManager.current = { ...configManager.current, features: prevFeatures };
    }
  });

  it('supports live plugin pause/activate and custom plugin register/unregister without reload', () => {
    pluginManager.initializeActivePlugins();
    pluginManager.togglePlugin('custom-analytics', true);
    expect(applyFilters('plugin_diagnostics_ping', [])).toContain('custom-analytics');

    // Pausing immediately stops the plugin's hook callback with zero reload
    pluginManager.togglePlugin('custom-analytics', false);
    expect(applyFilters('plugin_diagnostics_ping', [])).not.toContain('custom-analytics');

    // Register & unregister a custom declarative plugin live
    pluginManager.registerPlugin({
      id: 'audit-ping-plugin',
      name: 'Audit Ping Plugin',
      hookName: 'router_after_route',
      description: 'Test custom plugin'
    });
    expect(applyFilters('plugin_diagnostics_ping', [])).toContain('audit-ping-plugin');

    expect(pluginManager.unregisterPlugin('audit-ping-plugin')).toBe(true);
    expect(applyFilters('plugin_diagnostics_ping', [])).not.toContain('audit-ping-plugin');
    pluginManager.togglePlugin('custom-analytics', true);
  });

  it('applies customizable Theme tokens, Custom CSS, and Footer configuration dynamically', () => {
    themeEngine.applyCustomCss('.custom-test-rule { color: #ff00aa; }', true);
    const styleEl = document.getElementById('foundation-custom-css');
    expect(styleEl).not.toBeNull();
    expect(styleEl.textContent).toContain('.custom-test-rule');

    const prevFooter = configManager.current.footer;
    configManager.current = {
      ...configManager.current,
      footer: {
        brand: { show: true, title: 'Custom Brand Co', tagline: 'Custom Tagline Here' },
        legal: { show: true, heading: 'Policies', links: [{ label: 'Custom Terms', url: '/terms' }] },
        newsletter: { show: false },
        social: { show: true, heading: 'Connect', links: [{ name: 'github', url: 'https://github.com/custom' }] },
        copyrightText: 'Custom Copyright 2026',
        showPoweredBy: false
      }
    };

    const footerEl = document.createElement('app-footer');
    document.body.appendChild(footerEl);
    expect(footerEl.textContent).toContain('Custom Brand Co');
    expect(footerEl.textContent).toContain('Custom Copyright 2026');
    expect(footerEl.querySelector('#footer-newsletter-form')).toBeNull();
    expect(footerEl.innerHTML).toContain('https://github.com/custom');
    expect(footerEl.textContent).not.toContain('Powered by');
    footerEl.remove();
    configManager.current = { ...configManager.current, footer: prevFooter };
  });

  it('enforces full 6-role RBAC matrix (prospect, subscriber, member, affiliate, editor, admin)', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response('<section>Mock View</section>', { status: 200, headers: { 'Content-Type': 'text/html' } });
    const prevBypass = window.__FOUNDATION_DEV_BYPASS__;
    window.__FOUNDATION_DEV_BYPASS__ = false;
    store.dispatch('SET_DEV_MODE', false);
    store.dispatch('SET_SIMULATED_USER_TIER', null);

    try {
      const testRouter = new Router({
        '/home': { title: 'Home', viewPath: './pages/home/home.html' },
        '/login': { title: 'Login', viewPath: './pages/login.html' },
        '/account': { title: 'Account', viewPath: './pages/account.html' },
        '/admin': { title: 'Admin', viewPath: './pages/admin/admin.html' }
      }, true);

      // 1. Prospect blocked from /admin and /account -> /login
      store.dispatch('SET_USER', null);
      await testRouter.loadRoute('/admin');
      expect(document.title).toContain('Login');
      await testRouter.loadRoute('/account');
      expect(document.title).toContain('Login');

      // 2. Subscriber, Member, Affiliate blocked from /admin -> /account
      for (const role of ['subscriber', 'member', 'affiliate']) {
        store.dispatch('SET_USER', { uid: `${role}-1`, email: `${role}@test.com`, isAdmin: false, role });
        await testRouter.loadRoute('/admin');
        expect(document.title).toContain('Account');
      }

      // 3. Editor allowed /admin, blocked from ALL 11 restricted Admin tabs, allowed CMS/pages/media/kanban
      store.dispatch('SET_USER', { uid: 'ed-1', email: 'editor@test.com', isAdmin: false, role: 'editor' });
      await testRouter.loadRoute('/admin');
      expect(document.title).toContain('Admin');
      for (const forbidden of ['site', 'business', 'config', 'products', 'finances', 'plugins', 'spark', 'vas', 'users', 'security', 'seo']) {
        expect(canAccessAdminTab(forbidden, 'editor', defaultConfig.features).allowed).toBe(false);
      }
      for (const allowed of ['cms', 'pages', 'media', 'kanban', 'events']) {
        expect(canAccessAdminTab(allowed, 'editor', defaultConfig.features).allowed).toBe(true);
      }

      // 4. Admin allowed /admin and all enabled tabs
      store.dispatch('SET_USER', { uid: 'adm-1', email: 'admin@test.com', isAdmin: true, role: 'admin' });
      await testRouter.loadRoute('/admin');
      expect(document.title).toContain('Admin');
      for (const tab of ['site', 'business', 'config', 'products', 'finances', 'plugins', 'spark', 'vas', 'users', 'security', 'seo']) {
        expect(canAccessAdminTab(tab, 'admin', defaultConfig.features).allowed).toBe(true);
      }
    } finally {
      globalThis.fetch = origFetch;
      store.dispatch('SET_USER', null);
      window.__FOUNDATION_DEV_BYPASS__ = prevBypass;
    }
  });

  it('AuthorCard renders valid base64 initials SVG when avatarUrl is null and preserves R2 relative avatar URLs', async () => {
    await import('../../components/global/AuthorCard.js');
    const prevCfg = configManager.current;
    try {
      // 1. Null avatarUrl + no siteLogo -> clean base64 SVG monogram (never src="#")
      configManager.current = {
        ...prevCfg,
        siteLogo: null,
        authorProfile: { name: 'Earl Alex', role: 'Founder', avatarUrl: null, fullBio: 'Builder.' }
      };
      const card1 = document.createElement('author-card');
      card1.setAttribute('layout', 'full');
      document.body.appendChild(card1);
      const img1 = card1.querySelector('img');
      expect(img1).not.toBeNull();
      expect(img1.getAttribute('src')).toMatch(/^data:image\/svg\+xml;base64,/);
      expect(img1.getAttribute('src')).not.toBe('#');
      card1.remove();

      // 2. Relative R2 CDN avatarUrl is preserved cleanly
      configManager.current = {
        ...prevCfg,
        authorProfile: { name: 'Earl Alex', role: 'Founder', avatarUrl: '/api/media?r2=public/branding/owner.jpg', fullBio: 'Builder.' }
      };
      const card2 = document.createElement('author-card');
      document.body.appendChild(card2);
      const img2 = card2.querySelector('img');
      expect(img2.getAttribute('src')).toBe('/api/media?r2=public/branding/owner.jpg');
      card2.remove();
    } finally {
      configManager.current = prevCfg;
    }
  });

  it('RadioCoordinator syncs page & sticky bar metadata/time and stops competing page media', async () => {
    const { RadioCoordinator, formatMediaTime } = await import('../../core/radio.js');
    expect(formatMediaTime(0)).toBe('00:00');
    expect(formatMediaTime(65)).toBe('01:05');
    expect(formatMediaTime(3661)).toBe('1:01:01');

    const coord = new RadioCoordinator();
    const events = [];
    const unsub = coord.subscribe((st) => events.push(st));

    // Add a mock playing <video> on the page to verify conflict prevention
    const videoEl = document.createElement('video');
    let videoPaused = false;
    Object.defineProperty(videoEl, 'paused', { get: () => videoPaused, configurable: true });
    videoEl.pause = () => { videoPaused = true; };
    document.body.appendChild(videoEl);

    // 1. User plays episode from page -> sticky bar receives page title/artist/source and page video pauses
    coord.loadTrack({
      id: 'ep-1',
      src: './assets/sample-media/foundation-sample-podcast-ep01.mp3',
      title: 'Episode 1: Architecture',
      artist: 'Sovereign Podcast',
      isLive: false,
      source: 'page'
    });
    coord.pauseOtherPageMedia();
    expect(videoPaused).toBe(true);
    expect(coord.getState().title).toBe('Episode 1: Architecture');
    expect(coord.getState().source).toBe('page');

    // Simulate real duration and seeking
    coord.state.duration = 120;
    coord.seekPercent(0.5);
    expect(coord.getState().currentTime).toBe(60);

    // 2. User switches track on sticky bar -> overrides page track cleanly
    coord.loadTrack({
      id: 'live-stream',
      src: './assets/sample-media/foundation-sample-radio-jingle.mp3',
      title: 'Foundation Live Broadcaster',
      artist: 'Sovereign Radio Network',
      isLive: true,
      source: 'sticky'
    });
    expect(coord.getState().source).toBe('sticky');
    expect(coord.isSameTrack({ id: 'ep-1', src: './assets/sample-media/foundation-sample-podcast-ep01.mp3' })).toBe(false);

    unsub();
    videoEl.remove();
  });
});
