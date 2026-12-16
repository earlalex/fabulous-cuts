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
  } catch (err) {
    console.warn('[Fabulous Cuts Preload]: Hydrator warning:', err);
  }
})();
