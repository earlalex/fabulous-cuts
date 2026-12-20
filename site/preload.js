/**
 * site/preload.js — Synchronous Pre-Boot Hydrator for Fabulous Cuts Scottsdale
 * Seeds the Obsidian & Brass barbershop theme, Scottsdale identity, and AI concierge
 * before Foundation Core boots — zero core edits required.
 */
(function hydrateFabulousCuts() {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    const SEED_KEY = 'fabulous_cuts_overlay_hydrated_v3';

    const FABULOUS_THEME = {
      name: 'Fabulous Cuts Obsidian & Brass',
      colors: {
        primary: '#C89B3C',
        primaryHover: '#E0B454',
        surface: '#16191D',
        surfaceAlt: '#121519',
        background: '#0E1012',
        textPrimary: '#F4F4F6',
        textSecondary: '#A0A8B4',
        border: '#1F242A',
        accent: '#8B4513',
        danger: '#D94F4F'
      },
      typography: {
        fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSizeBase: '16px',
        headingWeight: '800',
        primaryFont: 'Inter',
        bodyFont: 'Inter',
        accentFont: 'monospace'
      },
      layout: {
        borderRadius: '4px',
        containerMaxWidth: '1240px',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)'
      }
    };

    const FABULOUS_CONFIG = {
      siteTitle: 'Fabulous Cuts',
      siteTagline: 'Precision fades, straight-razor grooming, live Friday night comedy, and local media in North Scottsdale.',
      isInstalled: true,
      adminEmails: ['fabulouscuts.scottsdale@gmail.com', 'admin@earlalex.com'],
      chatbot: {
        enabled: true,
        name: 'Fabulous Cuts Concierge',
        systemPrompt: 'You are the Google Workspace AI concierge for Fabulous Cuts in North Scottsdale (20701 N. Scottsdale Rd, Suite 103C). Help guests check live availability and book haircuts, fades, beard sculpting, or royal shaves directly onto our barbers Google Workspace calendars (Maria, Marcus V., Devon R., or First Available — remind them of code SAVE5 for $5 off online booking), reserve Friday Comedy Night seats (7 PM - 10 PM), or inquire about advertising on our 9 in-shop HD TVs.',
        welcomeMessage: 'Welcome to Fabulous Cuts Scottsdale! I can check live barber availability and book your chair directly on our Google Calendar (code SAVE5 for $5 off), grab Friday Comedy Night seats, or set up 9-TV in-shop ads.',
        voiceWelcomeMessage: 'Thank you for calling Fabulous Cuts in North Scottsdale. I can book your haircut or shave directly onto our barbers calendar. How can I help you today?'
      },
      calendarBooking: {
        timeZone: 'America/Phoenix',
        providerLabel: 'Preferred Barber / Stylist',
        allowAnyProvider: true,
        slotStepMin: 30,
        defaultDurationMin: 45,
        promoHint: 'SAVE5',
        workspaceDomain: 'fabulouscuts.com',
        services: [
          { id: 'svc-haircuts-fades', title: 'Haircuts & Precision Fades', durationMin: 45, price: 45, onlinePrice: 40 },
          { id: 'svc-beard-grooming', title: 'Beard Grooming & Straight-Razor Shaving', durationMin: 30, price: 35, onlinePrice: 30 },
          { id: 'svc-facial-hair-art', title: 'Facial Hair Design & Beard Art', durationMin: 45, price: 55, onlinePrice: 50 },
          { id: 'svc-hot-towel-shave', title: 'Hot Towel Treatments & Royal Shaves', durationMin: 40, price: 50, onlinePrice: 45 },
          { id: 'svc-executive-package', title: 'The Full Executive Package', durationMin: 75, price: 85, onlinePrice: 80 }
        ],
        providers: [
          {
            id: 'maria',
            name: 'Maria',
            role: 'Master Barber & Detail Specialist',
            specialty: 'Precision Fades, Scissor Work & Executive Cuts',
            calendarId: 'maria@fabulouscuts.com',
            personalEmail: '',
            bookingUrl: '',
            startHour: 9,
            endHour: 19,
            daysOff: [],
            active: true
          },
          {
            id: 'marcus',
            name: 'Marcus V.',
            role: 'Senior Fade & Beard Art Specialist',
            specialty: 'Skin Fades, Geometric Razor Art & Beard Sculpting',
            calendarId: 'marcus@fabulouscuts.com',
            personalEmail: '',
            bookingUrl: '',
            startHour: 9,
            endHour: 19,
            daysOff: [],
            active: true
          },
          {
            id: 'devon',
            name: 'Devon R.',
            role: 'Master Barber & Royal Shave Specialist',
            specialty: 'Hot Towel Rituals, Classic Tapers & Straight-Razor Shaves',
            calendarId: 'devon@fabulouscuts.com',
            personalEmail: '',
            bookingUrl: '',
            startHour: 9,
            endHour: 19,
            daysOff: [],
            active: true
          }
        ]
      },
      thirdPartyConnectors: [
        {
          id: 'yodeck-tv-signage',
          name: 'Fabulous Cuts 9-TV Digital Signage (Yodeck)',
          category: 'TV Signage',
          description: 'Push approved local Scottsdale sponsor spots and shop promos straight to our 9 in-shop HD TVs.',
          baseUrl: 'https://app.yodeck.com/api/v2',
          testPath: '/media/?limit=1',
          authType: 'token',
          authHeaderName: 'Authorization',
          secretBindingName: 'YODECK_API_TOKEN',
          allowedMethods: ['GET', 'POST', 'PATCH'],
          allowedPathPrefixes: ['/media', '/playlists', '/screens', '/schedules'],
          publicReadAllowed: false,
          enabled: true,
          triggerHooks: []
        }
      ],
      businessProfile: {
        isConfigured: true,
        legalName: 'Fabulous Cuts',
        dba: 'Fabulous Cuts Barbershop & Comedy Lounge',
        entityType: 'llc',
        address: '20701 North Scottsdale Road, Suite 103C',
        city: 'Scottsdale',
        state: 'AZ',
        zip: '85255',
        country: 'US',
        email: 'fabulouscuts.scottsdale@gmail.com',
        supportEmail: 'fabulouscuts.scottsdale@gmail.com',
        phone: '(480) 513-1099',
        naicsCode: '812111',
        naicsDefinition: 'Barber Shops'
      },
      features: {
        webRadioPlayer: false
      }
    };

    document.documentElement.setAttribute('data-foundation-theme', 'fabulous-cuts');

    const existingThemeRaw = localStorage.getItem('foundation_theme_config');
    if (!existingThemeRaw || existingThemeRaw.includes('Foundation Default') || !localStorage.getItem(SEED_KEY)) {
      localStorage.setItem('foundation_theme_config', JSON.stringify(FABULOUS_THEME));
    }

    if (!localStorage.getItem(SEED_KEY)) {
      let existingCfg = {};
      try { existingCfg = JSON.parse(localStorage.getItem('foundation_config') || '{}'); } catch (_) {}
      const merged = {
        ...existingCfg,
        ...FABULOUS_CONFIG,
        features: { ...(existingCfg.features || {}), ...FABULOUS_CONFIG.features },
        chatbot: { ...(existingCfg.chatbot || {}), ...FABULOUS_CONFIG.chatbot },
        businessProfile: { ...(existingCfg.businessProfile || {}), ...FABULOUS_CONFIG.businessProfile }
      };
      localStorage.setItem('foundation_config', JSON.stringify(merged));
      localStorage.setItem(SEED_KEY, 'true');
    }

    // Mount synchronous pre-paint branded loading screen so Foundation Core never flashes before assets load
    const params = new URLSearchParams(window.location.search || '');
    if (params.get('fresh') !== '1') {
      mountSiteBootLoader();
    }
  } catch (err) {
    console.warn('[Fabulous Cuts Preload]: Hydrator warning:', err);
  }

  function mountSiteBootLoader() {
    if (typeof document === 'undefined' || document.getElementById('site-boot-loader')) return;

    const startedAt = Date.now();
    const MIN_DISPLAY_MS = 220;
    const MAX_WAIT_MS = 3800;

    document.documentElement.classList.add('site-booting');
    document.documentElement.setAttribute('aria-busy', 'true');

    const styleEl = document.createElement('style');
    styleEl.id = 'site-boot-loader-style';
    styleEl.textContent = `
      html.site-booting {
        background: #0e1012 !important;
        overflow: hidden !important;
      }
      html.site-booting > body {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      #site-boot-loader {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1.05rem;
        padding: 2rem;
        background: radial-gradient(circle at 50% 42%, #1b1812 0%, #121519 52%, #0e1012 100%);
        color: #f4f4f6;
        font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        text-align: center;
        opacity: 1;
        visibility: visible;
        transition: opacity 0.38s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.38s ease;
      }
      #site-boot-loader.is-dismissed {
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
      }
      #site-boot-loader .sbl-crest {
        width: 58px;
        height: 58px;
        border-radius: 50%;
        border: 1.5px solid rgba(200, 155, 60, 0.65);
        background: rgba(200, 155, 60, 0.08);
        display: grid;
        place-items: center;
        font-size: 1.15rem;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #e0b454;
        box-shadow: 0 0 32px rgba(200, 155, 60, 0.18);
      }
      #site-boot-loader .sbl-title {
        font-size: clamp(1.35rem, 3.6vw, 1.85rem);
        font-weight: 800;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: #f4f4f6;
        margin: 0;
      }
      #site-boot-loader .sbl-tagline {
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.22em;
        text-transform: uppercase;
        color: #c89b3c;
        margin: 0;
      }
      #site-boot-loader .sbl-track {
        width: min(200px, 56vw);
        height: 2px;
        border-radius: 999px;
        background: rgba(244, 244, 246, 0.12);
        overflow: hidden;
        position: relative;
        margin-top: 0.25rem;
      }
      #site-boot-loader .sbl-bar {
        position: absolute;
        inset: 0 auto 0 0;
        width: 44%;
        border-radius: 999px;
        background: linear-gradient(90deg, transparent, #c89b3c, #e0b454, transparent);
        animation: sbl-sweep 1.25s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      }
      @keyframes sbl-sweep {
        0% { transform: translateX(-110%); }
        100% { transform: translateX(250%); }
      }
      @media (prefers-reduced-motion: reduce) {
        #site-boot-loader { transition: opacity 0.15s ease, visibility 0.15s ease; }
        #site-boot-loader .sbl-bar { animation: none; width: 100%; background: #c89b3c; opacity: 0.8; }
      }
    `;
    (document.head || document.documentElement).appendChild(styleEl);

    const loader = document.createElement('div');
    loader.id = 'site-boot-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-live', 'polite');
    loader.setAttribute('aria-label', 'Loading Fabulous Cuts Scottsdale');
    loader.innerHTML = `
      <div class="sbl-crest" aria-hidden="true">FC</div>
      <div class="sbl-title">Fabulous Cuts</div>
      <p class="sbl-tagline">North Scottsdale · Barbershop &amp; Comedy Lounge</p>
      <div class="sbl-track" aria-hidden="true"><div class="sbl-bar"></div></div>
    `;
    document.documentElement.appendChild(loader);

    let dismissed = false;
    let routeReady = false;
    let routeReadyTimer = null;
    let appObserver = null;

    const waitForWindowLoad = () =>
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));

    const waitForFonts = () =>
      document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();

    const waitForVisibleImages = () => {
      const imgs = Array.from(document.querySelectorAll('#global-header img, #app img, #global-footer img'));
      const vh = window.innerHeight || 900;
      const critical = imgs.filter((img) => {
        if (!img.getAttribute('src')) return false;
        const loadingAttr = (img.getAttribute('loading') || '').toLowerCase();
        if (loadingAttr !== 'lazy') return true;
        try {
          const rect = img.getBoundingClientRect();
          return rect.height > 0 && rect.top < vh * 1.25;
        } catch (_) {
          return false;
        }
      });
      if (critical.length === 0) return Promise.resolve();
      return Promise.all(
        critical.map((img) => {
          if (img.complete) {
            return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
          }
          return new Promise((resolve) => {
            const done = () => {
              img.removeEventListener('load', done);
              img.removeEventListener('error', done);
              resolve();
            };
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
          });
        })
      );
    };

    const dismissLoader = () => {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(failsafeTimer);
      if (routeReadyTimer) clearTimeout(routeReadyTimer);
      if (appObserver) {
        appObserver.disconnect();
        appObserver = null;
      }
      document.documentElement.classList.remove('site-booting');
      document.documentElement.removeAttribute('aria-busy');
      requestAnimationFrame(() => {
        loader.classList.add('is-dismissed');
        setTimeout(() => {
          loader.remove();
          styleEl.remove();
        }, 420);
      });
    };

    const finishAfterAssets = () => {
      if (dismissed || routeReady) return;
      routeReady = true;
      routeReadyTimer = setTimeout(() => {
        Promise.all([waitForWindowLoad(), waitForFonts(), waitForVisibleImages()])
          .then(() => {
            const remaining = Math.max(0, MIN_DISPLAY_MS - (Date.now() - startedAt));
            setTimeout(() => {
              requestAnimationFrame(() => requestAnimationFrame(dismissLoader));
            }, remaining);
          })
          .catch(dismissLoader);
      }, 60);
    };

    window.addEventListener('pageLoaded', finishAfterAssets, { once: true });

    const watchSetupWizard = () => {
      const app = document.getElementById('app');
      if (!app) return;
      if (app.querySelector('master-setup-wizard, .no-js-banner')) {
        finishAfterAssets();
        return;
      }
      if (typeof MutationObserver !== 'undefined') {
        appObserver = new MutationObserver(() => {
          if (app.querySelector('master-setup-wizard, .no-js-banner')) {
            finishAfterAssets();
          }
        });
        appObserver.observe(app, { childList: true, subtree: true });
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', watchSetupWizard, { once: true });
    } else {
      watchSetupWizard();
    }

    const failsafeTimer = setTimeout(dismissLoader, MAX_WAIT_MS);
  }
})();
