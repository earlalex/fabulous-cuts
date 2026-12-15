import { getFirestore, doc, getDoc, setDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { __Protect__ } from './protect.js';
import { errorHandler } from './error-handler.js';

const SANDBOX_STORAGE_KEY = 'foundation_dev_sandbox_config';

function isLocalHostname() {
  if (typeof window === 'undefined' || !window.location) return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '';
}

/**
 * Default configuration object for the Foundation Framework
 * Zero real credentials — all API keys default to empty strings.
 * @type {Object}
 */
export const defaultConfig = {
  siteTitle: "Fabulous Cuts",
  siteTagline: "Precision fades, straight-razor grooming, live Friday night comedy, and local media in North Scottsdale.",
  siteDomain: typeof window !== 'undefined' ? window.location.origin : '',
  isInstalled: false,
  adminEmails: ['fabulouscuts.scottsdale@gmail.com', 'admin@earlalex.com'],
  monthlySnapshotDay: 1,
  sectionWizards: {
    section1: false,
    section2: false,
    section3: false,
    section4: false
  },
  site: {
    isConfigured: false,
    companyName: "",
    siteName: ""
  },
  api: {
    isConfigured: false
  },
  firebase: {
    apiKey: "",
    projectId: "",
    authDomain: ""
  },
  thirdParty: {
    lookerStudioEmbedUrl: "",
    ga4PropertyId: ""
  },
  analytics: {
    googleAnalyticsId: ""
  },
  cloudflare: {
    zoneId: "",
    pagesUrl: "",
    workerApiKey: "",
    workflowUrl: "/api/workflow-trigger",
    vtUrl: "/api/virustotal-scan"
  },
  security: {
    monthlyScanEnabled: false,
    isConfigured: false,
    zapApiUrl: "https://wwtesw.zaproxy.org/",
    zapApiKey: ""
  },
  seoMyRankAddr: {
    apiKey: "",
    costPerRequest: 0.01,
    totalSpent: 0,
    requestCount: 0
  },
  chatbot: {
    enabled: true,
    name: "Fabulous Cuts Concierge",
    systemPrompt: "You are the concierge for Fabulous Cuts in North Scottsdale (20701 N. Scottsdale Rd, Suite 103C). Help guests book haircuts/fades/shaves (remind them of code SAVE5 for $5 off online booking), reserve seats for The Fabulous Comedy Experience every Friday 7 PM - 10 PM, watch The Fabulous Experience video series, or inquire about advertising on our 9 in-shop TVs.",
    welcomeMessage: "Welcome to Fabulous Cuts Scottsdale! Ready to book a cut (code SAVE5 for $5 off), grab Friday Comedy Night seats, or advertise on our 9 in-shop TVs?",
    openaiApiKey: "",
    telnyxApiKey: "",
    telnyxPhoneNumber: "",
    twilioAccountSid: "",
    twilioAuthToken: "",
    twilioPhoneNumber: "",
    voiceWelcomeMessage: "Thank you for calling Fabulous Cuts in North Scottsdale. How can I help you today?"
  },
  lastpass: {
    provisioningHash: "",
    companyId: "",
    apiEndpoint: "https://lastpass.com/enterprise/api.php",
    isConfigured: false
  },
  vault: {},
  googleBusiness: {
    placeId: "",
    starRating: 4.9,
    totalReviews: 142
  },
  adsense: {
    publisherId: "",
    slotId: "",
    enableInFeed: false
  },
  features: {
    shop: true,
    events: true,
    education: true,
    podcast: true,
    docs: true,
    videoPortal: true,
    photoGallery: true,
    chatWidget: true,
    webRadioPlayer: true,
    aiSparkAgent: true,
    imagenAiGenerator: true,
    googleReviews: true,
    adSenseUnits: false,
    web3CryptoCheckout: true,
    vaHub: true,
    marketingWorkflows: true,
    securityScanners: true,
    telephony: true,
    dummyDataGenerator: true
  },
  customCss: "",
  activeThemeConfig: null,
  serverHealth: {},
  lmsConfig: {
    achievements: [],
    certificateDefaults: {}
  },
  // Newly added structured configs for section setup wizards
  businessProfile: {
    legalName: "Fabulous Cuts",
    dba: "Fabulous Cuts Barbershop & Comedy Lounge",
    ein: "",
    entityType: "llc",
    address: "20701 North Scottsdale Road, Suite 103C",
    city: "Scottsdale",
    state: "AZ",
    zip: "85255",
    country: "US",
    email: "fabulouscuts.scottsdale@gmail.com",
    supportEmail: "fabulouscuts.scottsdale@gmail.com",
    phone: "(480) 513-1099",
    privacyUrl: "/privacy",
    termsUrl: "/terms",
    refundUrl: "/refunds",
    duns: "",
    bankName: "",
    bankRouting: "",
    bankAccount: "",
    naicsCode: "812111",
    naicsDefinition: "Barber Shops",
    isConfigured: true
  },
  stripe: {
    publishableKey: "",
    secretKey: "",
    priceId: "",
    webhookSecret: "",
    achFee: 500, // flat $5.00 fee in cents
    enableAch: false,
    isConfigured: false
  },
  email: {
    defaultFromEmail: "noreply@earlalex.com",
    primaryProvider: "MailChannels (Free Cloudflare)",
    inboundForwardingTarget: "admin@earlalex.com",
    isConfigured: false
  },
  google: {
    clientId: "",
    clientSecret: "",
    ownerEmail: ""
  },
  aiConfig: {
    geminiApiKey: "",
    openaiApiKey: "",
    preferredProvider: "gemini"
  },
  virustotal: {
    apiKey: ""
  },
  wise: {
    apiKey: "",
    profileId: "",
    sandbox: true
  },
  marketing: {
    gmailSender: "",
    defaultSenderAlias: "Notification System",
    defaultDelay: 24,
    defaultTrigger: "user_signup",
    isConfigured: false
  },
  vaHub: {
    apiKey: "",
    pipelineId: "",
    onboardingTemplate: "Welcome to our team! Please complete your onboarding...",
    welcomeEmailSubject: "Welcome to the Team!",
    isConfigured: false
  },
  geminiSpark: {
    apiKey: "",
    frequency: "Daily Audit",
    autonomyMode: "Strict Approval Mode",
    permissions: {
      draftWisePayrolls: true,
      monitorInventory: true,
      reviewHipaaLogs: true,
      autoApproveNonFinancial: false
    }
  },
  iconSet: "default",
  customIconData: null,
  appointments: {
    operatingDays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
    operatingHours: { start: "09:00", end: "17:00" },
    duration: 30,
    buffer: 15,
    notifications: {
      adminEmail: true,
      appointeeEmail: true,
      adminAlert: true
    },
    consultationFee: 150,
    depositRule: "percentage",
    depositAmount: 50,
    depositPercentage: 20
  },
  navigation: [
    { label: "Home", url: "/home", target: "_self", requiredRole: "public" },
    { label: "Book & Services", url: "/contact", target: "_self", requiredRole: "public" },
    { label: "Comedy Nights", url: "/events", target: "_self", requiredRole: "public" },
    { label: "Videos", url: "/videos", target: "_self", requiredRole: "public" },
    { label: "9-TV Ads", url: "/advertise", target: "_self", requiredRole: "public" },
    { label: "Shop", url: "/shop", target: "_self", requiredRole: "public" },
    { label: "Lookbook", url: "/gallery", target: "_self", requiredRole: "public" },
    { label: "About", url: "/about", target: "_self", requiredRole: "public" }
  ],
  footer: {
    brand: {
      show: true,
      title: "Foundation",
      tagline: "A custom zero-build web framework for modern serverless architectures."
    },
    legal: {
      show: true,
      heading: "Legal & Policies",
      links: [
        { label: "Terms of Use", url: "/terms" },
        { label: "Privacy Policy", url: "/privacy" },
        { label: "Cookie Settings", url: "/cookies" }
      ]
    },
    newsletter: {
      show: true,
      heading: "Newsletter",
      text: "Subscribe to our newsletter for exclusive updates.",
      consentCopy: "I agree to receive email communications and accept the privacy policy."
    },
    social: {
      show: true,
      heading: "Follow Us",
      links: [
        { name: "twitter", url: "https://x.com" },
        { name: "linkedin", url: "https://linkedin.com" },
        { name: "youtube", url: "https://youtube.com" },
        { name: "github", url: "https://github.com" },
        { name: "facebook", url: "https://facebook.com" },
        { name: "instagram", url: "https://instagram.com" }
      ]
    }
  }
};

const legacyMap = {
  'SEO_RANK_MY_ADDR_API_KEY': ['seoMyRankAddr', 'apiKey'],
  'SEO_RANK_MY_ADDR_ENDPOINT': ['seoMyRankAddr', 'apiEndpoint'],
  'GA4_MEASUREMENT_ID': ['analytics', 'googleAnalyticsId'],
  'LOOKER_STUDIO_EMBED_URL': ['thirdParty', 'lookerStudioEmbedUrl'],
  'GEMINI_API_KEY': ['aiConfig', 'geminiApiKey'],
  'OPENAI_API_KEY': ['aiConfig', 'openaiApiKey'],
  'FIREBASE_API_KEY': ['firebase', 'apiKey'],
  'FIREBASE_PROJECT_ID': ['firebase', 'projectId'],
  'CLOUDFLARE_ACCOUNT_ID': ['cloudflare', 'zoneId'],
  'CLOUDFLARE_API_TOKEN': ['cloudflare', 'workerApiKey'],
  'STRIPE_SECRET_KEY': ['stripe', 'secretKey'],
  'STRIPE_PUBLISHABLE_KEY': ['stripe', 'publishableKey'],
  'STRIPE_WEBHOOK_SECRET': ['stripe', 'webhookSecret'],
  'STRIPE_MEMBERSHIP_PRICE_ID': ['stripe', 'priceId'],
  'WISE_API_KEY': ['wise', 'apiKey'],
  'WISE_PROFILE_ID': ['wise', 'profileId'],
  'WISE_REFERRAL_LINK': ['wise', 'referralLink'],
  'ONLINE_JOBS_AFFILIATE_LINK': ['onlineJobs', 'affiliateLink'],
  'GOOGLE_CLIENT_ID': ['google', 'clientId'],
  'GOOGLE_CLIENT_SECRET': ['google', 'clientSecret'],
  'GOOGLE_SERVICE_ACCOUNT_TOKEN': ['google', 'serviceAccountToken'],
  'TELNYX_API_KEY': ['chatbot', 'telnyxApiKey'],
  'TELNYX_PHONE_NUMBER': ['chatbot', 'telnyxPhoneNumber'],
  'TWILIO_ACCOUNT_SID': ['chatbot', 'twilioAccountSid'],
  'TWILIO_AUTH_TOKEN': ['chatbot', 'twilioAuthToken'],
  'TWILIO_PHONE_NUMBER': ['chatbot', 'twilioPhoneNumber'],
  'VIRUSTOTAL_API_KEY': ['virustotal', 'apiKey'],
  'LASTPASS_CID': ['lastpass', 'companyId'],
  'LASTPASS_HASH': ['lastpass', 'provisioningHash']
};

function getNestedValue(obj, path) {
  if (!obj) return undefined;
  let current = obj;
  for (const key of path) {
    if (current === null || current === undefined) return undefined;
    current = current[key];
  }
  return current;
}

function getStandardizedValue(obj, key) {
  if (obj && obj[key] !== undefined) {
    return obj[key];
  }
  const path = legacyMap[key];
  if (path) {
    return getNestedValue(obj, path);
  }
  return undefined;
}

export function isRealCredential(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length < 5) return false;
  if (/mock|demo|YOUR_|_key_992|_id_01|_secret_99|sk_test_123|pk_test_456|whsec_mock|price_abc|sk_test_simulated|AIzaSy_fb_mock/i.test(trimmed)) {
    return false;
  }
  return true;
}

/**
 * Strips all server-only secret fields so they can NEVER be persisted to
 * browser localStorage or public Firestore `settings/config`.
 * All sensitive credentials belong strictly in Cloudflare Pages Encrypted Secrets (`secret_text`).
 */
const TOP_LEVEL_SECRET_KEYS = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'GEMINI_API_KEY',
  'OPENAI_API_KEY',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_SERVICE_ACCOUNT_TOKEN',
  'FIREBASE_SERVICE_ACCOUNT_JSON',
  'TELNYX_API_KEY',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_API_KEY_SECRET',
  'WISE_API_KEY',
  'VIRUSTOTAL_API_KEY',
  'CLOUDFLARE_API_TOKEN',
  'LASTPASS_HASH',
  'RESEND_API_KEY',
  'ADMIN_TOKEN',
  'ZAP_API_KEY',
  'SEO_RANK_MY_ADDR_API_KEY',
  'stripeSecretKey',
  'stripeWebhookSecret',
  'geminiApiKey',
  'openaiApiKey',
  'googleClientSecret',
  'googleServiceAccountToken',
  'telnyxApiKey',
  'twilioAuthToken',
  'wiseApiKey',
  'vtApiKey',
  'lastpassHash'
];

const NESTED_SECRET_PATHS = [
  ['stripe', 'secretKey'],
  ['stripe', 'webhookSecret'],
  ['aiConfig', 'geminiApiKey'],
  ['aiConfig', 'openaiApiKey'],
  ['geminiSpark', 'apiKey'],
  ['google', 'clientSecret'],
  ['google', 'serviceAccountToken'],
  ['chatbot', 'openaiApiKey'],
  ['chatbot', 'telnyxApiKey'],
  ['chatbot', 'twilioAuthToken'],
  ['chatbot', 'twilioApiKeySecret'],
  ['wise', 'apiKey'],
  ['virustotal', 'apiKey'],
  ['cloudflare', 'workerApiKey'],
  ['security', 'zapApiKey'],
  ['lastpass', 'provisioningHash'],
  ['seoMyRankAddr', 'apiKey'],
  ['vaHub', 'apiKey'],
  ['email', 'resendApiKey'],
  ['email', 'smtpPassword']
];

export function sanitizePublicConfig(rawCfg) {
  if (!rawCfg || typeof rawCfg !== 'object') return {};
  // Use JSON clone so Proxy-wrapped objects (e.g. configManager.current) serialize cleanly without DataCloneError
  let clone;
  try {
    clone = JSON.parse(JSON.stringify(rawCfg));
  } catch {
    clone = { ...rawCfg };
  }

  for (const key of TOP_LEVEL_SECRET_KEYS) {
    if (key in clone) delete clone[key];
  }

  for (const path of NESTED_SECRET_PATHS) {
    let cursor = clone;
    for (let i = 0; i < path.length - 1; i++) {
      if (!cursor || typeof cursor !== 'object') {
        cursor = null;
        break;
      }
      cursor = cursor[path[i]];
    }
    if (cursor && typeof cursor === 'object') {
      const leaf = path[path.length - 1];
      if (leaf in cursor) {
        cursor[leaf] = '';
      }
    }
  }

  return clone;
}

export function getEnvVariable(key) {
  // Check window context, configManager, LocalStorage, or process env
  const directVal = (typeof window !== 'undefined' && window.env?.[key]) ||
                    (typeof configManager !== 'undefined' && configManager.current?.[key]) ||
                    (typeof localStorage !== 'undefined' && localStorage.getItem(`env_${key}`)) ||
                    (typeof process !== 'undefined' && process.env?.[key]) ||
                    '';
  if (directVal !== '') return directVal;

  // Check legacy mappings
  const path = legacyMap[key];
  if (path) {
    const legacyVal = getNestedValue(typeof configManager !== 'undefined' ? configManager.current : null, path);
    if (legacyVal !== undefined && legacyVal !== null) {
      return String(legacyVal);
    }
  }
  return '';
}

/**
 * ConfigManager (ProtectJS-hardened) manages application configuration state.
 * Handles loading from localStorage, isolated Local Dev Sandbox Mode (sessionStorage),
 * Firestore syncing, and one-click Clean-Slate Handoff resets.
 */
export const ConfigManager = __Protect__(false, class ConfigManager {
  constructor() {
    this.__activeConfig = null;
    this.__sandboxConfig = null;
    this.__syncPromiseChain = Promise.resolve();
    this.__resetGeneration = 0;

    this.__Interface__ = {
      init: { __boundary: true, __return: 'Promise<boolean>' },
      saveToFirebase: { __boundary: true, __params: ['object'], __return: 'Promise<boolean>' },
      saveSetupCredentials: { __boundary: true, __params: ['object'], __return: 'Promise<boolean>' },
      syncToFirestore: { __return: 'Promise<boolean>' },
      isSandboxMode: { __return: 'boolean' },
      enableSandboxMode: { __boundary: true, __params: ['object?'], __return: 'boolean' },
      disableSandboxMode: { __boundary: true, __return: 'boolean' },
      setSandboxCredential: { __boundary: true, __params: ['string', 'string'], __return: 'boolean' },
      getSandboxOverrides: { __return: 'object' },
      isModuleConfigured: { __params: ['string'], __return: 'boolean' },
      getMissingConfigKeys: { __params: ['string'], __return: 'Array' },
      resetPlatform: { __boundary: true, __return: 'Promise' },
      prepareCleanHandoff: { __boundary: true, __return: 'Promise<boolean>' },
    };

    this.__loadFromLocalStorage();
    this.__loadSandboxFromSession();
  }

  __getLocalStorageConfig() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
    const saved = localStorage.getItem('foundation_config');
    if (saved) {
      try {
        const parsed = sanitizePublicConfig(JSON.parse(saved));
        return {
          ...defaultConfig,
          ...parsed,
          features: { ...defaultConfig.features, ...(parsed.features || {}) }
        };
      } catch {
        return null;
      }
    }
    return null;
  }

  __loadFromLocalStorage() {
    const saved = this.__getLocalStorageConfig();
    if (saved) {
      this.__activeConfig = saved;
    } else {
      this.__activeConfig = structuredClone ? structuredClone(defaultConfig) : JSON.parse(JSON.stringify(defaultConfig));
    }
  }

  __loadSandboxFromSession() {
    if (typeof sessionStorage === 'undefined' || !isLocalHostname()) {
      this.__sandboxConfig = null;
      return;
    }
    try {
      const raw = sessionStorage.getItem(SANDBOX_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.__sandboxConfig = parsed;
        }
      }
    } catch {
      this.__sandboxConfig = null;
    }
  }

  isSandboxMode() {
    return isLocalHostname() && this.__sandboxConfig !== null;
  }

  enableSandboxMode(overrides = {}) {
    if (!isLocalHostname()) {
      console.warn('[ConfigManager]: Local Dev Sandbox Mode is strictly restricted to localhost.');
      return false;
    }
    this.__sandboxConfig = {
      ...(this.__sandboxConfig || {}),
      ...overrides,
      __enabledAt: new Date().toISOString()
    };
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(this.__sandboxConfig));
      }
    } catch { /* ignore */ }
    return true;
  }

  disableSandboxMode() {
    this.__sandboxConfig = null;
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(SANDBOX_STORAGE_KEY);
      }
    } catch { /* ignore */ }
    return true;
  }

  setSandboxCredential(key, value) {
    if (!isLocalHostname()) return false;
    if (!this.__sandboxConfig) {
      this.__sandboxConfig = { __enabledAt: new Date().toISOString() };
    }
    this.__sandboxConfig[key] = value;
    const path = legacyMap[key];
    if (path && path.length > 0) {
      let cursor = this.__sandboxConfig;
      for (let i = 0; i < path.length - 1; i++) {
        if (!cursor[path[i]] || typeof cursor[path[i]] !== 'object') {
          cursor[path[i]] = {};
        }
        cursor = cursor[path[i]];
      }
      cursor[path[path.length - 1]] = value;
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(this.__sandboxConfig));
      }
    } catch { /* ignore */ }
    return true;
  }

  getSandboxOverrides() {
    return this.__sandboxConfig ? { ...this.__sandboxConfig } : {};
  }

  async init() {
    console.log('[DEBUG CONFIG.JS]: configManager.init() starting...');
    this.__loadFromLocalStorage();
    this.__loadSandboxFromSession();

    let envInstalled = false;
    if (typeof context !== 'undefined' && context.env?.FOUNDATION_INSTALLED === 'true') {
      envInstalled = true;
    }
    if (typeof window !== 'undefined') {
      if (window.ENV?.FOUNDATION_INSTALLED === 'true' || window.ENV?.FOUNDATION_INSTALLED === true ||
          window.env?.FOUNDATION_INSTALLED === 'true' || window.env?.FOUNDATION_INSTALLED === true) {
        envInstalled = true;
      }
    }
    if (typeof process !== 'undefined' && process.env) {
      if (process.env.FOUNDATION_INSTALLED === 'true' || process.env.FOUNDATION_INSTALLED === true) {
        envInstalled = true;
      }
    }

    // Bootstrap strictly public client-safe config from Cloudflare Pages /api/public-config (zero secrets)
    if (typeof window !== 'undefined' && typeof fetch === 'function' && /^https?:$/i.test(window.location?.protocol || '')) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 2500);
        const pubRes = await fetch('/api/public-config', { signal: ctrl.signal });
        clearTimeout(tid);
        if (pubRes.ok) {
          const pub = await pubRes.json();
          if (pub.isInstalled === true) envInstalled = true;
          if (pub.firebase?.projectId && pub.firebase?.apiKey) {
            this.__activeConfig.firebase = {
              ...(this.__activeConfig.firebase || {}),
              projectId: this.__activeConfig.firebase?.projectId || pub.firebase.projectId,
              apiKey: this.__activeConfig.firebase?.apiKey || pub.firebase.apiKey,
              authDomain: this.__activeConfig.firebase?.authDomain || pub.firebase.authDomain,
              appId: this.__activeConfig.firebase?.appId || pub.firebase.appId
            };
            try {
              const { rebindAuthInstance } = await import('./auth.js');
              if (typeof rebindAuthInstance === 'function') rebindAuthInstance();
            } catch { /* ignore */ }
          }
          if (pub.stripe?.publishableKey && !this.__activeConfig.stripe?.publishableKey) {
            this.__activeConfig.stripe = { ...(this.__activeConfig.stripe || {}), publishableKey: pub.stripe.publishableKey };
          }
          if (pub.google?.clientId && !this.__activeConfig.google?.clientId) {
            this.__activeConfig.google = { ...(this.__activeConfig.google || {}), clientId: pub.google.clientId };
          }
          if (pub.analytics?.googleAnalyticsId && !this.__activeConfig.analytics?.googleAnalyticsId) {
            this.__activeConfig.analytics = { ...(this.__activeConfig.analytics || {}), googleAnalyticsId: pub.analytics.googleAnalyticsId };
          }
          if (pub.affiliates?.onlineJobsAffiliateLink) {
            this.__activeConfig.ONLINE_JOBS_AFFILIATE_LINK = this.__activeConfig.ONLINE_JOBS_AFFILIATE_LINK || pub.affiliates.onlineJobsAffiliateLink;
          }
          if (pub.affiliates?.wiseReferralLink) {
            this.__activeConfig.WISE_REFERRAL_LINK = this.__activeConfig.WISE_REFERRAL_LINK || pub.affiliates.wiseReferralLink;
          }
        }
      } catch {
        // Static / offline environments without Pages Functions safely ignore
      }
    }

    const localInstalled = this.__activeConfig && this.__activeConfig.isInstalled === true;

    let remoteInstalled = false;
    const fbCfg = this.__activeConfig?.firebase || {};
    const hasConfiguredFirebase = !!(
      fbCfg.projectId &&
      fbCfg.apiKey &&
      fbCfg.projectId !== 'unconfigured-foundation' &&
      fbCfg.projectId !== 'YOUR_PROJECT_ID' &&
      fbCfg.projectId !== 'demo-foundation-app' &&
      fbCfg.apiKey !== 'YOUR_API_KEY'
    );

    if (hasConfiguredFirebase) {
      try {
        const { getFirebaseApp } = await import('./auth.js');
        const db = getFirestore(getFirebaseApp());
        const configRef = doc(db, 'settings', 'config');

        const docSnap = await Promise.race([
          getDoc(configRef),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), 4000))
        ]);

        if (docSnap && docSnap.exists()) {
          const firestoreData = sanitizePublicConfig(docSnap.data());
          if (firestoreData.isInstalled === true) {
            remoteInstalled = true;
          }
          this.__activeConfig = {
            ...defaultConfig,
            ...firestoreData,
            features: { ...defaultConfig.features, ...(firestoreData.features || {}) }
          };
          if (envInstalled || remoteInstalled || localInstalled) {
            this.__activeConfig.isInstalled = true;
          }
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('foundation_config', JSON.stringify(sanitizePublicConfig(this.__activeConfig)));
          }
          console.log('[ConfigManager]: Master configuration synced from Firestore.');
        }
      } catch (err) {
        console.warn('[ConfigManager]: Firestore remote check failed, using local/env states:', err.message);
      }
    }

    const finalInstalled = envInstalled || remoteInstalled || localInstalled;
    if (finalInstalled) {
      this.__activeConfig.isInstalled = true;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('foundation_config', JSON.stringify(this.__activeConfig));
      }
      console.log('[ConfigManager]: Installation verified. Setup wizard bypassed.');
      return true;
    }

    console.warn('[ConfigManager]: Unconfigured environment. Setup Wizard required.');
    return false;
  }

  get current() {
    const rawConfig = this.__activeConfig || defaultConfig;
    const sandbox = this.isSandboxMode() ? this.__sandboxConfig : null;

    return new Proxy(rawConfig, {
      get(target, prop) {
        if (typeof prop === 'string') {
          if (sandbox) {
            if (prop in sandbox && sandbox[prop] !== undefined) {
              if (typeof sandbox[prop] === 'object' && sandbox[prop] !== null && typeof target[prop] === 'object' && target[prop] !== null && !Array.isArray(sandbox[prop])) {
                return { ...target[prop], ...sandbox[prop] };
              }
              return sandbox[prop];
            }
            if (legacyMap[prop]) {
              const sVal = getStandardizedValue(sandbox, prop);
              if (sVal !== undefined && sVal !== '') return sVal;
            }
          }
          if (legacyMap[prop]) {
            const val = getStandardizedValue(target, prop);
            if (val !== undefined) return val;
          }
        }
        return Reflect.get(target, prop);
      },
      set(target, prop, value) {
        if (typeof prop === 'string' && legacyMap[prop]) {
          const path = legacyMap[prop];
          if (path && path.length > 0) {
            let curr = target;
            for (let i = 0; i < path.length - 1; i++) {
              if (!curr[path[i]]) {
                curr[path[i]] = {};
              }
              curr = curr[path[i]];
            }
            curr[path[path.length - 1]] = value;
          }
        }
        return Reflect.set(target, prop, value);
      }
    });
  }

  set current(val) {
    this.__activeConfig = val;
  }

  async saveToFirebase(configPayload) {
    return await this.saveSetupCredentials(configPayload);
  }

  async saveSetupCredentials(configPayload) {
    // If Local Dev Sandbox Mode is active, keep secrets strictly in sessionStorage and never sync to Firestore
    if (this.isSandboxMode()) {
      this.enableSandboxMode(configPayload);
      this.__activeConfig = {
        ...this.__activeConfig,
        siteTitle: configPayload.siteTitle || this.__activeConfig.siteTitle,
        siteDomain: configPayload.siteDomain || this.__activeConfig.siteDomain,
        adminEmails: configPayload.adminEmails || this.__activeConfig.adminEmails,
        isInstalled: true,
        updatedAt: new Date().toISOString()
      };
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('foundation_config', JSON.stringify(this.__activeConfig));
      }
      console.log('[ConfigManager]: Sandbox credentials isolated in sessionStorage (Firestore write skipped).');
      return true;
    }

    const safePayload = sanitizePublicConfig({
      ...this.__activeConfig,
      ...configPayload,
      features: {
        ...defaultConfig.features,
        ...(this.__activeConfig?.features || {}),
        ...(configPayload?.features || {})
      },
      isInstalled: true,
      updatedAt: new Date().toISOString()
    });

    this.__activeConfig = safePayload;

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('foundation_config', JSON.stringify(safePayload));
    }
    console.log('[ConfigManager]: Public configuration saved to LocalStorage (server secrets stripped).');

    this.syncToFirestore().catch(err => {
      console.warn('[ConfigManager]: Background Firestore sync failed:', err.message);
    });
    return true;
  }

  async syncToFirestore() {
    if (this.isSandboxMode()) return true;
    this.__syncPromiseChain = this.__syncPromiseChain
      .then(() => this.__performFirestoreSync())
      .catch(() => this.__performFirestoreSync());
    return await this.__syncPromiseChain;
  }

  async __performFirestoreSync() {
    const startGen = this.__resetGeneration;
    const currentSnapshot = sanitizePublicConfig({ ...this.__activeConfig });
    try {
      const db = getFirestore();
      const configRef = doc(db, 'settings', 'config');

      await Promise.race([
        setDoc(configRef, currentSnapshot, { merge: true }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore write timeout')), 5000))
      ]);

      // Abort stale write-back if a Clean-Slate Handoff / Reset occurred mid-flight
      if (this.__resetGeneration !== startGen) {
        return false;
      }

      console.log('[ConfigManager]: Configuration synced to Firestore successfully.');
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('foundation_config', JSON.stringify(currentSnapshot));
      }

      try {
        const { syncOutboxToFirestore, flushSensitiveLocalData } = await import('./db.js');
        if (typeof syncOutboxToFirestore === 'function') await syncOutboxToFirestore();
        if (typeof flushSensitiveLocalData === 'function') flushSensitiveLocalData();
      } catch (syncErr) {
        console.warn('[ConfigManager]: Outbox sync/flush after successful write failed.', syncErr.message);
      }

      return true;
    } catch (err) {
      console.warn('[ConfigManager]: Persisted locally. Firestore sync pending auth/rules.', err.message);
      try {
        if (typeof localStorage !== 'undefined') {
          const outbox = JSON.parse(localStorage.getItem('foundation_outbox') || '[]');
          const filtered = outbox.filter(item => !(item.collection === 'settings' && item.docId === 'config'));
          filtered.push({
            id: `settings_config_${Date.now()}`,
            collection: 'settings',
            docId: 'config',
            data: currentSnapshot,
            timestamp: new Date().toISOString()
          });
          localStorage.setItem('foundation_outbox', JSON.stringify(filtered));
          console.log('[ConfigManager]: Queued settings/config write to /foundation_outbox.');
        }
      } catch (outboxErr) {
        console.error('[ConfigManager]: Failed to write settings/config to outbox queue:', outboxErr);
      }
      return true;
    }
  }

  /**
   * Section-wide Wizards configurations
   */
  isSection1Configured() {
    const local = this.current;
    return local.sectionWizards?.section1 === true && this.isApiKeysConfigured();
  }

  isSection2Configured() {
    const local = this.current;
    return local.sectionWizards?.section2 === true && this.isFinancesConfigured();
  }

  isSection3Configured() {
    const local = this.current;
    return local.sectionWizards?.section3 === true && this.isMarketingConfigured();
  }

  isSection4Configured() {
    const local = this.current;
    return local.sectionWizards?.section4 === true && this.isSecurityConfigured();
  }

  /**
   * Sequential Wizard readiness getters
   */
  isGoogleWorkspaceConfigured() {
    const local = this.current;
    const g = local.google || {};
    return !!(g.clientId && g.clientSecret && g.ownerEmail && g.clientId !== '' && g.clientSecret !== '');
  }

  isFirebaseConfigured() {
    const local = this.current;
    const fb = local.firebase || {};
    return !!(fb.apiKey && fb.projectId && fb.authDomain && fb.apiKey !== '' && fb.projectId !== '');
  }

  isCloudflareConfigured() {
    const local = this.current;
    const cf = local.cloudflare || {};
    return !!(cf.zoneId && cf.pagesUrl && cf.workerApiKey && cf.zoneId !== '');
  }

  isLastpassConfigured() {
    const local = this.current;
    const lp = local.lastpass || {};
    return !!(lp.provisioningHash && lp.companyId && lp.provisioningHash !== '');
  }

  /**
   * Explicit readiness guards for every admin section
   */
  isConfigured() {
    return !!(this.current?.isInstalled && this.current?.adminEmails?.length > 0);
  }

  async resetPlatform() {
    return await this.prepareCleanHandoff();
  }

  /**
   * One-Click Clean-Slate Handoff Reset:
   * Wipes all local test state, localStorage, sessionStorage (including Dev Sandbox keys),
   * IndexedDB caches, logs out active sessions, and resets `isInstalled = false`
   * so the next recipient is greeted immediately by the First-Run Setup Wizard.
   */
  async prepareCleanHandoff() {
    this.__resetGeneration += 1;
    this.__sandboxConfig = null;

    const purgeStorage = () => {
      if (typeof localStorage !== 'undefined') {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('foundation_') || k.startsWith('env_') || k === 'emailForSignIn')) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
    };

    purgeStorage();

    if (typeof window !== 'undefined') {
      window.__FOUNDATION_DEV_BYPASS__ = false;
      window.__FOUNDATION_FREEZE_TEST_STATE__ = false;
    }

    // Wipe local IndexedDB tables
    try {
      if (typeof indexedDB !== 'undefined') {
        const dbNames = ['FoundationFinancesDB', 'FoundationDB', 'firebaseLocalStorageDb'];
        await Promise.all(
          dbNames.map(
            (name) =>
              new Promise((resolve) => {
                try {
                  const req = indexedDB.deleteDatabase(name);
                  req.onsuccess = () => resolve();
                  req.onerror = () => resolve();
                  req.onblocked = () => resolve();
                } catch {
                  resolve();
                }
              })
          )
        );
      }
    } catch (e) {
      console.warn('[ConfigManager]: IndexedDB reset warning:', e);
    }

    try {
      const [{ authManager }, { store }] = await Promise.all([
        import('./auth.js'),
        import('./store.js')
      ]);
      await authManager.logout();
      store.dispatch('SET_DEV_MODE', false);
      store.dispatch('LOGOUT');
    } catch (err) {
      console.warn('[ConfigManager]: Post-reset auth/store cleanup warning:', err.message);
    }

    // Final synchronous reset after all async teardowns so no in-flight write can resurrect state
    this.__resetGeneration += 1;
    this.__sandboxConfig = null;
    purgeStorage();
    this.__activeConfig = {
      ...(structuredClone ? structuredClone(defaultConfig) : JSON.parse(JSON.stringify(defaultConfig))),
      isInstalled: false
    };

    console.log('[ConfigManager]: Clean-Slate Handoff complete. Platform reset to First-Run Setup Wizard.');
    return true;
  }

  isBrandConfigured() {
    const local = this.current;
    if (local.sectionWizards?.section1 === true) return true;
    const isFlagged = local.site?.isConfigured === true;
    const hasParams = !!(local.siteTitle && local.siteDomain && local.siteTitle !== 'Foundation Framework' && local.siteTitle !== '');
    return isFlagged || hasParams;
  }

  isApiKeysConfigured() {
    const local = this.current;
    const fb = local.firebase || {};
    const google = local.google || {};
    const verifiedOnCloudflare = local.serverHealth?.firebase === true;
    if (verifiedOnCloudflare && isRealCredential(fb.apiKey) && isRealCredential(fb.projectId)) {
      return true;
    }
    return isRealCredential(fb.apiKey) && isRealCredential(fb.projectId) && isRealCredential(google.clientId) && isRealCredential(google.clientSecret);
  }

  isBusinessConfigured() {
    const local = this.current;
    const biz = local.businessProfile || {};
    return !!(biz.legalName && biz.address && biz.ein && biz.naicsCode && biz.legalName !== '');
  }

  isFinancesConfigured() {
    const local = this.current;
    const stripe = local.stripe || {};
    if (local.serverHealth?.payments === true && isRealCredential(stripe.publishableKey)) {
      return true;
    }
    return isRealCredential(stripe.secretKey) && isRealCredential(stripe.publishableKey);
  }

  isMarketingConfigured() {
    const local = this.current;
    const mkt = local.marketing || {};
    return !!(mkt.gmailSender && mkt.defaultTrigger && mkt.gmailSender !== '');
  }

  isSecurityConfigured() {
    const local = this.current;
    const vt = local.virustotal || {};
    if (local.serverHealth?.security === true) return true;
    return isRealCredential(vt.apiKey);
  }

  isVaHubConfigured() {
    const local = this.current;
    const va = local.vaHub || {};
    return isRealCredential(va.apiKey);
  }

  /**
   * Check if a specific module is properly configured
   * @param {string} moduleName - Name of the module to check
   * @returns {boolean} True if module is configured, false otherwise
   */
  isModuleConfigured(moduleName) {
    const config = this.current;
    
    const moduleConfigs = {
      'site-brand': () => {
        return this.isBrandConfigured();
      },
      'api-keys': () => {
        return this.isApiKeysConfigured();
      },
      'business-legal': () => {
        return this.isBusinessConfigured();
      },
      'finances-ach': () => {
        return this.isFinancesConfigured();
      },
      'chatbot-voice': () => {
        const chat = config.chatbot || {};
        const hasTelnyx = !!(chat.telnyxApiKey && chat.telnyxPhoneNumber);
        const hasTwilio = !!(chat.twilioAccountSid && chat.twilioAuthToken && chat.twilioPhoneNumber);
        return !!(chat.enabled && (hasTelnyx || hasTwilio));
      },
      'security-ops': () => {
        return this.isSecurityConfigured();
      },
      'seo-analytics': () => {
        const third = config.thirdParty || {};
        return !!(third.ga4PropertyId || third.lookerStudioEmbedUrl);
      }
    };

    const checker = moduleConfigs[moduleName];
    if (!checker) {
      console.warn(`[ConfigEngine]: Unknown module "${moduleName}" in configuration check`);
      return false;
    }

    try {
      return checker();
    } catch (err) {
      console.error(`[ConfigEngine]: Error checking module "${moduleName}":`, err);
      return false;
    }
  }

  /**
   * Get missing configuration keys for a module
   * @param {string} moduleName - Name of the module to check
   * @returns {Array<string>} Array of missing configuration keys
   */
  getMissingConfigKeys(moduleName) {
    const config = this.current;
    const missing = [];

    const moduleRequirements = {
      'site-brand': [
        { key: 'siteTitle', path: 'siteTitle', label: 'Site Title' },
        { key: 'siteDomain', path: 'siteDomain', label: 'Site Domain' }
      ],
      'api-keys': [
        { key: 'google.clientId', path: 'google.clientId', label: 'Google Client ID' },
        { key: 'google.clientSecret', path: 'google.clientSecret', label: 'Google Client Secret' },
        { key: 'firebase.apiKey', path: 'firebase.apiKey', label: 'Firebase API Key' },
        { key: 'firebase.projectId', path: 'firebase.projectId', label: 'Firebase Project ID' },
        { key: 'cloudflare.zoneId', path: 'cloudflare.zoneId', label: 'Cloudflare Zone ID' },
        { key: 'cloudflare.workerApiKey', path: 'cloudflare.workerApiKey', label: 'Cloudflare Worker API Key' }
      ],
      'business-legal': [
        { key: 'businessProfile.legalName', path: 'businessProfile.legalName', label: 'Business Name' },
        { key: 'businessProfile.address', path: 'businessProfile.address', label: 'Business Address' },
        { key: 'businessProfile.ein', path: 'businessProfile.ein', label: 'EIN / Tax ID' },
        { key: 'businessProfile.naicsCode', path: 'businessProfile.naicsCode', label: 'NAICS Industry Code' }
      ],
      'finances-ach': [
        { key: 'stripe.secretKey', path: 'stripe.secretKey', label: 'Stripe Secret Key' },
        { key: 'stripe.publishableKey', path: 'stripe.publishableKey', label: 'Stripe Publishable Key' },
        { key: 'stripe.priceId', path: 'stripe.priceId', label: 'Stripe Price ID' }
      ],
      'chatbot-voice': [
        { key: 'chatbot.enabled', path: 'chatbot.enabled', label: 'Chatbot Enabled' },
        { key: 'chatbot.telnyxApiKey', path: 'chatbot.telnyxApiKey', label: 'Telnyx API Key (or Twilio)' }
      ],
      'security-ops': [
        { key: 'virustotal.apiKey', path: 'virustotal.apiKey', label: 'VirusTotal API Key' }
      ],
      'seo-analytics': [
        { key: 'thirdParty.ga4PropertyId', path: 'thirdParty.ga4PropertyId', label: 'GA4 Property ID' },
        { key: 'thirdParty.lookerStudioEmbedUrl', path: 'thirdParty.lookerStudioEmbedUrl', label: 'Looker Studio URL' }
      ]
    };

    const requirements = moduleRequirements[moduleName];
    if (!requirements) return missing;

    for (const req of requirements) {
      const keys = req.path.split('.');
      let value = config;
      for (const key of keys) {
        value = value?.[key];
      }
      if (!value || value === '' || value === 'YOUR_API_KEY' || value === 'YOUR_PROJECT_ID') {
        missing.push(req.label);
      }
    }

    return missing;
  }
});

export const configManager = new ConfigManager();
