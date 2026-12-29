/**
 * shared/foundation-sync/affiliates.mjs
 *
 * Single Source of Truth for Black Sage LLC / Foundation Affiliate & Referral Links.
 * Automatically synchronized across:
 *   1. Foundation Core    (`foundation-main` -> Web /admin, AppFooter, Growth Hub)
 *   2. Foundation Studio  (`foundation-studio` -> Guided 6-Step Client Setup Wizard)
 *   3. Foundation Manager (`foundation-manager` -> Auto-scaffolded CLIENT_SETUP_GUIDE.md)
 *
 * HOW TO UPDATE:
 *   Paste your personal affiliate/referral URL into `affiliateUrl` (and optional client discount
 *   `promoCode`), then run `npm run sync:ecosystem`. Every "New Account" signup button across
 *   all 3 apps and every newly generated client guide updates automatically!
 *   - New clients without an account click `getSignupUrl(key)` -> opens `affiliateUrl` (or falls back to `signupUrl`).
 *   - Existing account holders click `consoleUrl` -> jumps straight to their API keys page.
 */

const RAW_AFFILIATES = {
  googleWorkspace: {
    name: 'Google Workspace',
    signupUrl: 'https://workspace.google.com/',
    consoleUrl: 'https://admin.google.com/',
    affiliateUrl: 'https://sharegoogleworkspace.advocate.impact.com/mzbaTkgu',
    promoCode: '',    // Google Workspace 10% codes are single-use per domain — send 1 fresh code per client privately
    hasAffiliateProgram: true,
    programPortal: 'https://refergoogleworkspace.withgoogle.com/',
    description: 'Sign up for business email, Google Calendar bookings, Drive catalog, and Sheets CRM.',
  },
  cloudflare: {
    name: 'Cloudflare Pages & Workers',
    signupUrl: 'https://dash.cloudflare.com/sign-up',
    consoleUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    affiliateUrl: '', // Cloudflare uses a Partner/MSP program (no public individual affiliate link)
    promoCode: '',
    hasAffiliateProgram: false,
    programPortal: 'https://www.cloudflare.com/partners/',
    description: 'Deploy zero-build edge functions, global CDN, free SSL, and static Pages for free.',
  },
  firebase: {
    name: 'Firebase (Google Cloud)',
    signupUrl: 'https://console.firebase.google.com/',
    consoleUrl: 'https://console.firebase.google.com/',
    affiliateUrl: '', // Optional Google Cloud Affiliate link via CJ Affiliate
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://cloud.google.com/partners',
    description: 'Free Spark plan authentication, user roles, and real-time Firestore database.',
  },
  stripe: {
    name: 'Stripe Payments & Billing',
    signupUrl: 'https://dashboard.stripe.com/register',
    consoleUrl: 'https://dashboard.stripe.com/apikeys',
    affiliateUrl: '', // Stripe uses Stripe Partner Ecosystem (no public per-signup affiliate link)
    promoCode: '',
    hasAffiliateProgram: false,
    programPortal: 'https://stripe.com/partners',
    description: 'Process credit cards, checkout, subscriptions, event tickets, and direct bank payouts.',
  },
  resend: {
    name: 'Resend Transactional Email',
    signupUrl: 'https://resend.com/signup',
    consoleUrl: 'https://resend.com/api-keys',
    affiliateUrl: '', // No public affiliate program (free 3,000 emails/mo tier)
    promoCode: '',
    hasAffiliateProgram: false,
    programPortal: 'https://resend.com/',
    description: 'Send automated booking confirmations, order receipts, and branded domain alerts.',
  },
  geminiSpark: {
    name: 'Google Gemini AI Studio',
    signupUrl: 'https://aistudio.google.com/app/apikey',
    consoleUrl: 'https://aistudio.google.com/app/apikey',
    affiliateUrl: '',
    promoCode: '',
    hasAffiliateProgram: false,
    programPortal: 'https://ai.google.dev/',
    description: 'Free-tier Gemini AI key powering your 24/7 website concierge and assistant.',
  },
  yodeck: {
    name: 'Yodeck Digital Signage',
    signupUrl: 'https://www.yodeck.com/',
    consoleUrl: 'https://app.yodeck.com/',
    affiliateUrl: '', // Paste your Yodeck Affiliate / Partner referral link
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://www.yodeck.com/partners/',
    description: 'Push approved sponsor commercials and promos straight to in-shop HD TVs.',
  },
  printful: {
    name: 'Printful Print-on-Demand',
    signupUrl: 'https://www.printful.com/',
    consoleUrl: 'https://developers.printful.com/',
    affiliateUrl: 'https://www.printful.com/a/16100060:fd04698b77b7ddd1794194a28560c43b',
    deepLinks: {
      startStore: 'https://www.printful.com/start-your-online-store-without-inventory/a/16100060:fd04698b77b7ddd1794194a28560c43b',
      catalog: 'https://www.printful.com/custom-products/a/16100060:fd04698b77b7ddd1794194a28560c43b',
      merchOnDemand: 'https://www.printful.com/merchandise-on-demand/a/16100060:fd04698b77b7ddd1794194a28560c43b',
    },
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://www.printful.com/dashboard/affiliate/affiliate-link',
    description: 'On-demand branded apparel and merch fulfillment with zero upfront inventory.',
  },
  printify: {
    name: 'Printify Print-on-Demand',
    signupUrl: 'https://printify.com/',
    consoleUrl: 'https://printify.com/app/account/api',
    affiliateUrl: '', // Paste your Printify 5% PartnerStack affiliate link (https://printify.com/affiliate/)
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://printify.com/affiliate/',
    description: 'Global print-on-demand catalog with automated fulfillment routing.',
  },
  namesilo: {
    name: 'NameSilo Domains',
    signupUrl: 'https://www.namesilo.com/',
    consoleUrl: 'https://www.namesilo.com/account_api.php',
    affiliateUrl: 'https://www.namesilo.com/?rid=6ceee89tg',
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://www.namesilo.com/account/apm',
    description: 'Wholesale domain registration with free WHOIS privacy and Cloudflare DNS connect.',
  },
  spaceship: {
    name: 'Spaceship Domains',
    signupUrl: 'https://www.spaceship.com/',
    consoleUrl: 'https://www.spaceship.com/application/api-manager/',
    affiliateUrl: '', // Paste your Spaceship Impact.com (25%-50%) affiliate link
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://www.spaceship.com/affiliate-program/',
    description: 'Modern low-cost domain registration and DNS management.',
  },
  wise: {
    name: 'Wise Business',
    signupUrl: 'https://wise.com/',
    consoleUrl: 'https://wise.com/',
    affiliateUrl: 'https://wise.com/invite/drhc/earla83',
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://wise.com/invite',
    description: 'Send international contractor payroll at true mid-market exchange rates.',
  },
  onlineJobs: {
    name: 'OnlineJobs.ph',
    signupUrl: 'https://www.onlinejobs.ph/',
    consoleUrl: 'https://www.onlinejobs.ph/',
    affiliateUrl: 'http://store.onlinejobs.ph/?aid=429019',
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://www.onlinejobs.ph/',
    description: 'Source top-tier technical and VA talent directly from the Philippines.',
  },
  lastpass: {
    name: 'LastPass Password Vault',
    signupUrl: 'https://www.lastpass.com/',
    consoleUrl: 'https://www.lastpass.com/',
    affiliateUrl: '',
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://www.lastpass.com/partners/affiliates',
    description: 'Secure company credentials and password provisioning.',
  },
  virusTotal: {
    name: 'VirusTotal API',
    signupUrl: 'https://www.virustotal.com/',
    consoleUrl: 'https://www.virustotal.com/gui/my-apikey',
    affiliateUrl: '',
    promoCode: '',
    hasAffiliateProgram: false,
    programPortal: 'https://www.virustotal.com/',
    description: 'Automated cybersecurity threat and malware scanning.',
  },
  telnyx: {
    name: 'Telnyx / Twilio Telephony',
    signupUrl: 'https://www.twilio.com/',
    consoleUrl: 'https://console.twilio.com/',
    affiliateUrl: '',
    promoCode: '',
    hasAffiliateProgram: false,
    programPortal: 'https://telnyx.com/partners',
    description: 'Voice and SMS webhook integration for AI support.',
  },
  googleAnalytics: {
    name: 'Google Analytics 4',
    signupUrl: 'https://analytics.google.com/',
    consoleUrl: 'https://analytics.google.com/',
    affiliateUrl: '',
    promoCode: '',
    hasAffiliateProgram: false,
    programPortal: 'https://analytics.google.com/',
    description: 'Industry-standard visitor and event tracking.',
  },
  elevenlabs: {
    name: 'ElevenLabs AI Audio',
    signupUrl: 'https://elevenlabs.io/',
    consoleUrl: 'https://elevenlabs.io/app/settings/api-keys',
    affiliateUrl: 'https://try.elevenlabs.io/gzbmmzih1gt7',
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://elevenlabs.io/affiliates',
    description: 'Studio-grade voice synthesis and AI concierge audio.',
  },
  coinbaseBusiness: {
    name: 'Coinbase Business & Commerce (Optional Crypto Wallet → Business Bank)',
    signupUrl: 'https://www.coinbase.com/business',
    consoleUrl: 'https://commerce.coinbase.com/',
    affiliateUrl: '', // Optional: paste your Coinbase affiliate/referral URL once approved
    promoCode: '',
    hasAffiliateProgram: true,
    programPortal: 'https://www.coinbase.com/affiliates',
    description: 'Optional regulated business crypto wallet linked to your LLC checking account + BTC/ETH/SOL/USDC checkout.',
  },
  amazonAssociates: {
    name: 'Amazon Associates (Public Web Hardware & Gear ONLY)',
    signupUrl: 'https://www.amazon.com/?tag=earlalex04-20',
    consoleUrl: 'https://affiliate-program.amazon.com/',
    affiliateUrl: 'https://www.amazon.com/?tag=earlalex04-20',
    associateTag: 'earlalex04-20',
    promoCode: '',
    webOnly: true, // Amazon Operating Agreement: public web pages only (NEVER emails, PDFs, or offline apps)
    disclosure: 'As an Amazon Associate I earn from qualifying purchases.',
    hasAffiliateProgram: true,
    programPortal: 'https://affiliate-program.amazon.com/',
    description: 'Recommended studio, podcast, and digital-signage hardware on public web pages (requires exact Amazon disclosure).',
  },
};

// Build frozen catalog with backwards-compatible `.url` (prefers affiliateUrl over signupUrl)
const frozenEntries = {};
for (const [key, item] of Object.entries(RAW_AFFILIATES)) {
  const effectiveUrl = String(item.affiliateUrl || '').trim() || item.signupUrl;
  frozenEntries[key] = Object.freeze({
    ...item,
    url: effectiveUrl,
    isAffiliateActive: Boolean(String(item.affiliateUrl || '').trim()),
  });
}

export const FRAMEWORK_AFFILIATES = Object.freeze(frozenEntries);

/**
 * Returns the affiliate referral signup URL when configured, falling back to the clean official signup URL.
 */
export function getSignupUrl(serviceKey, fallbackUrl = '') {
  const item = FRAMEWORK_AFFILIATES[serviceKey];
  if (!item) return fallbackUrl;
  return item.url || item.signupUrl || fallbackUrl;
}

/**
 * Returns the direct console / API-key page URL for clients who already have an account.
 */
export function getConsoleUrl(serviceKey, fallbackUrl = '') {
  const item = FRAMEWORK_AFFILIATES[serviceKey];
  if (!item) return fallbackUrl;
  return item.consoleUrl || item.signupUrl || fallbackUrl;
}

/**
 * Returns an optional client discount/referral promo code (e.g. Google Workspace 10% off code).
 */
export function getAffiliatePromo(serviceKey) {
  return String(FRAMEWORK_AFFILIATES[serviceKey]?.promoCode || '').trim();
}
