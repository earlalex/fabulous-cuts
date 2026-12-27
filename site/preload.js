/**
 * site/preload.js — Synchronous Pre-Boot Hydrator for Fabulous Cuts Scottsdale
 * Seeds the Obsidian & Crimson Red barbershop theme, Scottsdale identity, and AI concierge
 * before Foundation Core boots — zero core edits required.
 */
(function hydrateFabulousCuts() {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    const SEED_KEY = 'fabulous_cuts_overlay_hydrated_v4_crimson';

    const FABULOUS_THEME = {
      name: 'Fabulous Cuts Obsidian & Crimson',
      colors: {
        primary: '#C81E2B',
        primaryHover: '#E63946',
        onPrimary: '#FFFFFF',
        surface: '#141418',
        surfaceAlt: '#101014',
        background: '#0B0B0D',
        textPrimary: '#F8F7F4',
        textSecondary: '#A8A8B3',
        border: '#24242B',
        accent: '#7F1D1D',
        danger: '#F87171'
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
      adminEmails: ['contact@thefabulousexperience.com'],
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
        workspaceDomain: 'thefabulousexperience.com',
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
            calendarId: 'maria@thefabulousexperience.com',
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
            calendarId: 'marcus@thefabulousexperience.com',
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
            calendarId: 'devon@thefabulousexperience.com',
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
    if (
      !existingThemeRaw ||
      existingThemeRaw.includes('Foundation Default') ||
      existingThemeRaw.includes('Obsidian & Brass') ||
      existingThemeRaw.includes('#C89B3C') ||
      !localStorage.getItem(SEED_KEY)
    ) {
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

    const BOOT_MIN_DISPLAY_MS = 220;
    const NAV_MIN_DISPLAY_MS = 160;
    const BOOT_MAX_WAIT_MS = 5500;
    const NAV_MAX_WAIT_MS = 3200;

    document.documentElement.classList.add('site-booting');
    document.documentElement.setAttribute('aria-busy', 'true');

    const styleEl = document.createElement('style');
    styleEl.id = 'site-boot-loader-style';
    styleEl.textContent = `
      html.site-booting, html.site-transitioning {
        background: #0b0b0d !important;
        overflow: hidden !important;
      }
      html.site-booting > body {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      html.site-transitioning #app {
        opacity: 0 !important;
        transition: none !important;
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
        background: radial-gradient(circle at 50% 42%, #240c10 0%, #101014 52%, #0b0b0d 100%);
        color: #f8f7f4;
        font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        text-align: center;
        opacity: 1;
        visibility: visible;
        transition: opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.34s ease;
      }
      #site-boot-loader.is-instant {
        transition: none !important;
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
        border: 1.5px solid rgba(200, 30, 43, 0.78);
        background: rgba(200, 30, 43, 0.14);
        display: grid;
        place-items: center;
        font-size: 1.15rem;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #f8f7f4;
        box-shadow: 0 0 32px rgba(200, 30, 43, 0.28);
      }
      #site-boot-loader .sbl-title {
        font-size: clamp(1.35rem, 3.6vw, 1.85rem);
        font-weight: 800;
        letter-spacing: 0.18em;
        text-transform: uppercase;
        color: #f8f7f4;
        margin: 0;
      }
      #site-boot-loader .sbl-tagline {
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.22em;
        text-transform: uppercase;
        color: #ff6b74;
        margin: 0;
      }
      #site-boot-loader .sbl-track {
        width: min(200px, 56vw);
        height: 2px;
        border-radius: 999px;
        background: rgba(248, 247, 244, 0.14);
        overflow: hidden;
        position: relative;
        margin-top: 0.25rem;
      }
      #site-boot-loader .sbl-bar {
        position: absolute;
        inset: 0 auto 0 0;
        width: 44%;
        border-radius: 999px;
        background: linear-gradient(90deg, transparent, #c81e2b, #ff6b74, transparent);
        animation: sbl-sweep 1.25s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      }
      @keyframes sbl-sweep {
        0% { transform: translateX(-110%); }
        100% { transform: translateX(250%); }
      }
      @media (prefers-reduced-motion: reduce) {
        #site-boot-loader { transition: opacity 0.15s ease, visibility 0.15s ease; }
        #site-boot-loader .sbl-bar { animation: none; width: 100%; background: #c81e2b; opacity: 0.85; }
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

    let activeToken = 1;
    let shownAt = Date.now();
    let isBootCycle = true;
    let failsafeTimer = null;

    const armFailsafe = (token, ms) => {
      clearTimeout(failsafeTimer);
      failsafeTimer = setTimeout(() => {
        if (token === activeToken) hide({ token, force: true });
      }, ms);
    };

    const show = ({ instant = true, maxWaitMs = NAV_MAX_WAIT_MS } = {}) => {
      activeToken += 1;
      const myToken = activeToken;
      shownAt = Date.now();
      isBootCycle = false;
      document.documentElement.classList.add('site-transitioning');
      document.documentElement.setAttribute('aria-busy', 'true');
      if (instant) loader.classList.add('is-instant');
      loader.classList.remove('is-dismissed');
      if (instant) {
        void loader.offsetWidth;
        loader.classList.remove('is-instant');
      }
      armFailsafe(myToken, maxWaitMs);
      return myToken;
    };

    const hide = ({ token = null, minDisplayMs = null, force = false } = {}) => {
      if (token !== null && token !== activeToken && !force) return;
      clearTimeout(failsafeTimer);
      const minMs = minDisplayMs ?? (isBootCycle ? BOOT_MIN_DISPLAY_MS : NAV_MIN_DISPLAY_MS);
      const wait = force ? 0 : Math.max(0, minMs - (Date.now() - shownAt));
      const myToken = activeToken;
      isBootCycle = false;
      setTimeout(() => {
        if (myToken !== activeToken && !force) return;
        document.documentElement.classList.remove('site-booting', 'site-transitioning');
        document.documentElement.removeAttribute('aria-busy');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (myToken === activeToken || force) {
              loader.classList.add('is-dismissed');
            }
          });
        });
      }, wait);
    };

    window.__FOUNDATION_LOADER__ = {
      show,
      hide,
      getActiveToken: () => activeToken,
    };

    armFailsafe(activeToken, BOOT_MAX_WAIT_MS);
  }
})();
