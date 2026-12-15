// functions/api/public-config.js
// Serves strictly PUBLIC, client-safe configuration from Cloudflare Pages bindings.
// NEVER exposes server secrets (STRIPE_SECRET_KEY, GEMINI_API_KEY, WISE_API_KEY, FIREBASE_SERVICE_ACCOUNT_JSON, ADMIN_TOKEN, etc.).

export async function onRequestGet(context) {
  const env = context.env || {};

  const projectId = (env.FIREBASE_PROJECT_ID || '').trim();
  const apiKey = (env.FIREBASE_API_KEY || '').trim();
  const authDomain = (env.FIREBASE_AUTH_DOMAIN || (projectId ? `${projectId}.firebaseapp.com` : '')).trim();
  const appId = (env.FIREBASE_APP_ID || '').trim();

  const payload = {
    isInstalled: env.FOUNDATION_INSTALLED === 'true',
    firebase: {
      projectId,
      apiKey,
      authDomain,
      appId
    },
    stripe: {
      publishableKey: (env.STRIPE_PUBLISHABLE_KEY || '').trim()
    },
    google: {
      clientId: (env.GOOGLE_CLIENT_ID || '').trim()
    },
    analytics: {
      googleAnalyticsId: (env.GA4_MEASUREMENT_ID || '').trim()
    },
    thirdParty: {
      lookerStudioEmbedUrl: (env.LOOKER_STUDIO_EMBED_URL || '').trim()
    },
    affiliates: {
      onlineJobsAffiliateLink: (env.ONLINE_JOBS_AFFILIATE_LINK || '').trim(),
      wiseReferralLink: (env.WISE_REFERRAL_LINK || '').trim()
    },
    adsense: {
      publisherId: (env.ADSENSE_PUBLISHER_ID || '').trim()
    }
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=60'
    }
  });
}
