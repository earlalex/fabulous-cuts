/**
 * site/preload.js — Synchronous Pre-Boot Hydrator for Fabulous Cuts Scottsdale
 * Hydrates Obsidian & Crimson theme, authentic 8-barber verified schedules,
 * full Men's/Women's/Kids/Waxing menu, Yodeck 9-TV connector, and AI concierge.
 */
(function hydrateFabulousCuts() {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    const SEED_KEY = 'fabulous_cuts_overlay_hydrated_v8_gbp_dynamic_clean';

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
      siteTagline: 'Cultured. Confident. Untouchable. North Scottsdale’s premier barbershop & grooming salon in Grayhawk Plaza.',
      logoUrl: './assets/media/fabulous-cuts-logo.png',
      siteLogo: {
        src: './assets/media/fabulous-cuts-logo.png',
        alt: 'Fabulous Cuts Official Hexagonal Crest'
      },
      navigation: [
        { label: 'Home', url: '/home', target: '_self', requiredRole: 'public' },
        { label: 'Services & Shop', url: '/shop', target: '_self', requiredRole: 'public' },
        { label: 'Lookbook', url: '/gallery', target: '_self', requiredRole: 'public' },
        { label: 'Videos', url: '/videos', target: '_self', requiredRole: 'public' },
        { label: 'Meet the Crew', url: '/about', target: '_self', requiredRole: 'public' },
        { label: 'Book Chair', url: '/contact', target: '_self', requiredRole: 'public' }
      ],
      isInstalled: true,
      adminEmails: ['contact@thefabulousexperience.com'],
      socialLinks: {
        youtube: 'https://www.youtube.com/@fabulousexperience-scottsdale',
        instagram: 'https://www.instagram.com/fabulouscomedyexperience/',
        website: 'https://thefabulousexperience.com'
      },
      chatbot: {
        enabled: true,
        name: 'Fabulous Cuts Concierge',
        systemPrompt: 'You are the AI concierge for Fabulous Cuts in Grayhawk Plaza, North Scottsdale (20701 N. Scottsdale Rd, Suite 103C, Scottsdale, AZ 85255; phone (480) 513-1099). Shop hours: Mon–Thu 9 AM–7 PM, Fri 9 AM–5 PM, Sat 9 AM–5 PM, Sun 10 AM–5 PM. Every haircut includes a signature hot towel and complimentary 1-minute massage. Founded by master barber Boris Shakarov alongside his mother Maria Shakarov and our licensed team of barbers & stylists. Clients can stack multiple services in a single appointment (duration automatically adds up) and choose a preferred specialist or Fair Round-Robin auto-assignment onto our live Google Workspace calendars. Mention promo code SAVE5 ($5 off online), our 9-TV local business advertising, or direct Friday night comedy inquiries to our sister network The Fabulous Experience (thefabulousexperience.com — FREE Friday open mic, sign-ups 7:30 PM, show 8–10 PM).',
        welcomeMessage: 'Welcome to Fabulous Cuts in Grayhawk Plaza! Book one or multiple stacked grooming services online with Boris, Maria, or any available licensed specialist (code SAVE5 for $5 off), check our Google reviews, or ask about 9-TV local ads.',
        voiceWelcomeMessage: 'Thank you for calling Fabulous Cuts in North Scottsdale. I can book your haircut, fade, shave, or stacked grooming services directly onto our crew’s calendar. How can I help you today?'
      },
      googleBusiness: {
        placeId: '',
        businessName: 'Fabulous Cuts',
        primaryCategory: 'Barber Shop & Grooming Salon',
        address: '20701 N. Scottsdale Rd, Suite 103C, Scottsdale, AZ 85255',
        phone: '(480) 513-1099',
        hoursSummary: 'Mon–Thu 9 AM–7 PM • Fri–Sat 9 AM–5 PM • Sun 10 AM–5 PM',
        mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Fabulous+Cuts+20701+N+Scottsdale+Rd+Suite+103C+Scottsdale+AZ+85255',
        reviewUrl: 'https://www.google.com/maps/search/?api=1&query=Fabulous+Cuts+20701+N+Scottsdale+Rd+Suite+103C+Scottsdale+AZ+85255',
        embedMapQuery: 'Fabulous Cuts, 20701 N Scottsdale Rd Suite 103C, Scottsdale, AZ 85255',
        starRating: 4.9,
        totalReviews: 475,
        showProfileCard: true,
        showMapEmbed: true,
        highlights: [
          'Signature Hot Towel + Free 1-Min Massage',
          'Men’s, Women’s & Kids Hair Care',
          'Walk-Ins & Online Multi-Service Booking',
          'Easy Free Parking in Grayhawk Plaza',
          '9 HD In-Shop Screens'
        ]
      },
      calendarBooking: {
        timeZone: 'America/Phoenix',
        providerLabel: 'Preferred Barber / Stylist',
        allowAnyProvider: true,
        allowMultiService: true,
        assignmentMode: 'round_robin',
        slotStepMin: 30,
        defaultDurationMin: 30,
        promoHint: 'SAVE5',
        workspaceDomain: 'thefabulousexperience.com',
        services: [
          { id: 'svc-mens-haircut', title: "Men's Haircut", durationMin: 30, price: 45, onlinePrice: 40 },
          { id: 'svc-skin-fade', title: 'Skin Fade', durationMin: 35, price: 45, onlinePrice: 40 },
          { id: 'svc-mens-senior', title: "Men's Senior Cut", durationMin: 30, price: 35, onlinePrice: 30 },
          { id: 'svc-buzz-cut', title: 'Buzz Cut', durationMin: 20, price: 35, onlinePrice: 30 },
          { id: 'svc-shape-up', title: 'Shape Up / Lineup', durationMin: 20, price: 30, onlinePrice: 25 },
          { id: 'svc-beard-trim', title: 'Beard Trim & Sculpt', durationMin: 30, price: 35, onlinePrice: 30 },
          { id: 'svc-hot-towel-shave', title: 'Hot Towel Face Shave', durationMin: 35, price: 45, onlinePrice: 40 },
          { id: 'svc-head-shave', title: 'Hot Towel Head Shave', durationMin: 35, price: 45, onlinePrice: 40 },
          { id: 'svc-wash-cut-shave', title: 'Wash, Cut & Shave Package', durationMin: 75, price: 100, onlinePrice: 95 },
          { id: 'svc-mens-color-camo', title: 'Grey Camouflage / Color Camo', durationMin: 30, price: 40, onlinePrice: 35 },
          { id: 'svc-mens-perm-color', title: "Men's Permanent Color", durationMin: 45, price: 60, onlinePrice: 55 },
          { id: 'svc-womens-haircut', title: "Women's Haircut", durationMin: 45, price: 45, onlinePrice: 40 },
          { id: 'svc-wash-cut-blow', title: 'Wash, Cut & Blow Dry', durationMin: 60, price: 99, onlinePrice: 94 },
          { id: 'svc-blow-dry-style', title: 'Blow Dry & Style', durationMin: 40, price: 50, onlinePrice: 45 },
          { id: 'svc-kids-junior', title: 'Junior Cut (Under 12)', durationMin: 30, price: 35, onlinePrice: 30 },
          { id: 'svc-kids-highschool', title: 'High-School Cut', durationMin: 30, price: 35, onlinePrice: 30 },
          { id: 'svc-black-mask-facial', title: 'Black Mask / Scrub Facial', durationMin: 30, price: 35, onlinePrice: 30 },
          { id: 'svc-waxing-single', title: 'Eyebrows, Ear or Lip Waxing', durationMin: 15, price: 25, onlinePrice: 20 },
          { id: 'svc-caviar-scrub', title: 'Caviar Face Scrub Treatment', durationMin: 40, price: 80, onlinePrice: 75 }
        ],
        providers: [
          {
            id: 'boris',
            name: 'Boris Shakarov',
            role: 'Owner & Master Barber',
            specialty: 'Precision Haircuts, Beard Sculpting & Royal Shaves',
            calendarId: 'boris@thefabulousexperience.com',
            startHour: 9,
            endHour: 19,
            daysOff: [],
            weeklyHours: { 0: [10, 17], 1: [11, 19], 2: [16, 19], 3: [11, 19], 4: [16, 19], 5: [11, 17], 6: [9, 17] },
            active: true
          },
          {
            id: 'maria',
            name: 'Maria (Marya Shakarov)',
            role: 'Master Barber & Stylist',
            specialty: 'Precision Fades, Scissor Cuts & Styling',
            calendarId: 'maria@thefabulousexperience.com',
            startHour: 9,
            endHour: 17,
            daysOff: [0, 3, 6],
            weeklyHours: { 1: [9, 17], 2: [9, 17], 4: [9, 17], 5: [9, 17] },
            active: true
          },
          {
            id: 'vilma',
            name: 'Vilma',
            role: 'Master Barber & Stylist',
            specialty: 'Men’s & Women’s Cuts, Color & Highlights',
            calendarId: 'vilma@thefabulousexperience.com',
            startHour: 9,
            endHour: 19,
            daysOff: [0, 6],
            weeklyHours: { 1: [9, 17], 2: [9, 17], 3: [12, 19], 4: [9, 17], 5: [9, 17] },
            active: true
          },
          {
            id: 'irina',
            name: 'Irina (Iryna Bodorina)',
            role: 'Master Barber & Stylist',
            specialty: 'Tailored Scissor Work, Women’s Cuts & Color',
            calendarId: 'irina@thefabulousexperience.com',
            startHour: 9,
            endHour: 17,
            daysOff: [0, 2, 4, 5, 6],
            weeklyHours: { 1: [9, 17], 3: [9, 17] },
            active: true
          },
          {
            id: 'freddi',
            name: 'Freddi',
            role: 'Master Barber',
            specialty: 'Skin Fades, Tapers & Beard Detailing',
            calendarId: 'freddi@thefabulousexperience.com',
            startHour: 10,
            endHour: 17,
            daysOff: [0, 1, 4, 5],
            weeklyHours: { 2: [10, 17], 3: [10, 17], 6: [10, 17] },
            active: true
          },
          {
            id: 'ellis',
            name: 'Ellis (Ellis Clark)',
            role: 'Barber & Fade Specialist',
            specialty: 'Skin Fades, Razor Lineups & Hair Designs',
            calendarId: 'ellis@thefabulousexperience.com',
            startHour: 11,
            endHour: 19,
            daysOff: [3, 6],
            weeklyHours: { 0: [11, 17], 1: [13, 19], 2: [13, 19], 4: [13, 19], 5: [11, 17] },
            active: true
          },
          {
            id: 'lolli',
            name: 'Lolli (Citalli Reyes Gutierrez)',
            role: 'Weekend Barber & Stylist',
            specialty: 'Weekend Fades, Family Cuts & Styling',
            calendarId: 'lolli@thefabulousexperience.com',
            startHour: 9,
            endHour: 17,
            daysOff: [1, 2, 3, 4, 5],
            weeklyHours: { 0: [10, 17], 6: [9, 17] },
            active: true
          },
          {
            id: 'tammy',
            name: 'Tammy (Tammy E. Adams)',
            role: 'Barber & Stylist',
            specialty: 'Classic Cuts, Women’s & Senior Cuts',
            calendarId: 'tammy@thefabulousexperience.com',
            startHour: 10,
            endHour: 18,
            daysOff: [0, 1, 2],
            weeklyHours: { 3: [10, 17], 4: [12, 18], 5: [10, 17], 6: [10, 17] },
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
        email: 'contact@thefabulousexperience.com',
        supportEmail: 'contact@thefabulousexperience.com',
        phone: '(480) 513-1099',
        naicsCode: '812111',
        naicsDefinition: 'Barber Shops'
      },
      email: {
        defaultFromEmail: 'contact@thefabulousexperience.com',
        primaryProvider: 'Google Workspace',
        inboundForwardingTarget: 'contact@thefabulousexperience.com',
        isConfigured: false
      },
      google: {
        ownerEmail: 'contact@thefabulousexperience.com'
      },
      marketing: {
        gmailSender: 'contact@thefabulousexperience.com',
        defaultSenderAlias: 'Fabulous Cuts Scottsdale'
      },
      billingIdentity: {
        businessName: 'Fabulous Cuts',
        billingEmail: 'contact@thefabulousexperience.com',
        replyToEmail: 'contact@thefabulousexperience.com',
        senderName: 'Fabulous Cuts Billing'
      },
      features: {
        education: false,
        academy: false,
        courses: false,
        podcast: false,
        liveStreaming: false,
        live: false,
        events: false,
        webRadioPlayer: false,
        docs: false,
        shop: true,
        videoPortal: true,
        photoGallery: true,
        googleReviews: true,
        chatWidget: true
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
        siteLogo: FABULOUS_CONFIG.siteLogo,
        navigation: FABULOUS_CONFIG.navigation,
        googleBusiness: { ...(existingCfg.googleBusiness || {}), ...FABULOUS_CONFIG.googleBusiness },
        adminEmails: ['contact@thefabulousexperience.com'],
        email: { ...(existingCfg.email || {}), ...FABULOUS_CONFIG.email },
        google: { ...(existingCfg.google || {}), ...FABULOUS_CONFIG.google },
        marketing: { ...(existingCfg.marketing || {}), ...FABULOUS_CONFIG.marketing },
        billingIdentity: { ...(existingCfg.billingIdentity || {}), ...FABULOUS_CONFIG.billingIdentity },
        features: { ...(existingCfg.features || {}), ...FABULOUS_CONFIG.features },
        chatbot: { ...(existingCfg.chatbot || {}), ...FABULOUS_CONFIG.chatbot },
        calendarBooking: { ...(existingCfg.calendarBooking || {}), ...FABULOUS_CONFIG.calendarBooking },
        businessProfile: { ...(existingCfg.businessProfile || {}), ...FABULOUS_CONFIG.businessProfile }
      };
      localStorage.setItem('foundation_config', JSON.stringify(merged));
      localStorage.setItem(SEED_KEY, 'true');
    }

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
        gap: 1rem;
        padding: 2rem;
        background: radial-gradient(circle at 50% 42%, #240c10 0%, #101014 52%, #0b0b0d 100%);
        color: #f8f7f4;
        font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        text-align: center;
        opacity: 1;
        visibility: visible;
        transition: opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.34s ease;
      }
      #site-boot-loader.is-instant { transition: none !important; }
      #site-boot-loader.is-dismissed { opacity: 0; visibility: hidden; pointer-events: none; }
      #site-boot-loader .sbl-logo {
        width: 82px;
        height: 82px;
        object-fit: contain;
        filter: drop-shadow(0 0 24px rgba(200, 30, 43, 0.42));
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
      <img class="sbl-logo" src="./assets/media/fabulous-cuts-logo.png" alt="Fabulous Cuts Crest" />
      <div class="sbl-title">Fabulous Cuts</div>
      <p class="sbl-tagline">Cultured &bull; Confident &bull; Untouchable</p>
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

    window.__FOUNDATION_LOADER__ = { show, hide, getActiveToken: () => activeToken };
    armFailsafe(activeToken, BOOT_MAX_WAIT_MS);
  }
})();
