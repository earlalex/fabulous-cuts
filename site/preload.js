/**
 * site/preload.js — Synchronous Pre-Boot Hydrator for Fabulous Cuts Scottsdale
 * Seeds the Obsidian & Brass barbershop theme, Scottsdale identity, and AI concierge
 * before Foundation Core boots — zero core edits required.
 */
(function hydrateFabulousCuts() {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    const SEED_KEY = 'fabulous_cuts_overlay_hydrated_v1';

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
        systemPrompt: 'You are the concierge for Fabulous Cuts in North Scottsdale (20701 N. Scottsdale Rd, Suite 103C). Help guests book haircuts/fades/shaves (remind them of code SAVE5 for $5 off online booking), reserve seats for The Fabulous Comedy Experience every Friday 7 PM - 10 PM, watch The Fabulous Experience video series, or inquire about advertising on our 9 in-shop TVs.',
        welcomeMessage: 'Welcome to Fabulous Cuts Scottsdale! Ready to book a cut (code SAVE5 for $5 off), grab Friday Comedy Night seats, or advertise on our 9 in-shop TVs?',
        voiceWelcomeMessage: 'Thank you for calling Fabulous Cuts in North Scottsdale. How can I help you today?'
      },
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
