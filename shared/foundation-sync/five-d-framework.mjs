/**
 * shared/foundation-sync/five-d-framework.mjs
 *
 * SINGLE SOURCE OF TRUTH for the 5D Business Structure across:
 *   - Foundation Core    (`foundation-main` — Web Platform, /admin, /docs, /education, AI COO/Writer)
 *   - Foundation Studio  (`foundation-studio` — Client Desktop Workspace)
 *   - Foundation Manager (`foundation-manager` — Agency Control Plane)
 *
 * Canonical 5D Business Structure:
 *   D1 · Direction — Mission, values, and purpose.
 *   D2 · Design    — Branding, packaging, and culture.
 *   D3 · Develop   — Product, service, and technology.
 *   D4 · Deliver   — Distribution, logistics, and strategy.
 *   D5 · Dominate  — Reporting, feedback, and scaling.
 *
 * Edit here and run `npm run sync:ecosystem -- --from=foundation` to synchronize all 3 repos.
 */

export const FIVE_D_VERSION = '1.0.0';

export const FIVE_D_PILLARS = Object.freeze([
  Object.freeze({
    index: 1,
    code: 'D1',
    id: 'direction',
    name: 'Direction',
    label: 'D1 · Direction',
    tagline: 'Mission, values, and purpose.',
    icon: '🧭',
    color: '#F2B84B',
    badgeBg: 'rgba(242, 184, 75, 0.16)',
    summary:
      'Define why your business exists, who you serve, your non-negotiable values, and the measurable outcomes guiding every move.',
    keyQuestion:
      'Why do we exist beyond revenue, who do we serve, and which non-negotiable values govern every decision?',
    lesson:
      'Every resilient enterprise begins with clarity before aesthetics or code. Locking your Purpose, Mission, Core Values, and KPIs first ensures your design, products, and marketing align instead of drifting.',
    checklist: Object.freeze([
      'Define Purpose (Why), Mission (What/Who/How), 9 Core Values, and 12 KPIs in the Foundation Worksheet.',
      'Complete Business Profile, legal entity details, hours, and Public Founder Profile.',
      'Organize strategic goals and quarterly execution milestones on the Kanban Task Board.',
    ]),
    adminTabs: Object.freeze(['business', 'profile', 'kanban']),
    studioViews: Object.freeze(['overview', 'setupwizard', 'business']),
    managerViews: Object.freeze(['fleet', 'lifecycle', 'settings']),
  }),
  Object.freeze({
    index: 2,
    code: 'D2',
    id: 'design',
    name: 'Design',
    label: 'D2 · Design',
    tagline: 'Branding, packaging, and culture.',
    icon: '🎨',
    color: '#A78BFA',
    badgeBg: 'rgba(167, 139, 250, 0.16)',
    summary:
      'Translate Direction into unmistakable visual identity, cohesive packaging, editorial voice, and lived brand culture.',
    keyQuestion:
      'Does every page, product, message, and customer touchpoint unmistakably reflect our identity, packaging standard, and culture?',
    lesson:
      'Design is the visual and cultural packaging of your Direction. Color psychology, typography, media quality, and page layout communicate authority and trust in under three seconds.',
    checklist: Object.freeze([
      'Synthesize your Brand Color Palette, Typography, and Archetype directly from your Direction Worksheet.',
      'Set Site Identity, logo, favicon, hero visuals, and WCAG-verified theme tokens in Site & Brand.',
      'Craft cohesive landing pages, blog stories, and media channels in Page Creator, CMS Publisher, and Media & Radio.',
    ]),
    adminTabs: Object.freeze(['site', 'pages', 'cms', 'media']),
    studioViews: Object.freeze(['business', 'uploader', 'codestudio']),
    managerViews: Object.freeze(['mstudio', 'inspector', 'clientapps']),
  }),
  Object.freeze({
    index: 3,
    code: 'D3',
    id: 'develop',
    name: 'Develop',
    label: 'D3 · Develop',
    tagline: 'Product, service, and technology.',
    icon: '⚙️',
    color: '#2CE6E6',
    badgeBg: 'rgba(44, 230, 230, 0.15)',
    summary:
      'Build sovereign products, courses, services, and zero-build cloud technology that your business owns 100%.',
    keyQuestion:
      'Are our products, services, and underlying cloud technology reliable, sovereign, and built to deliver real transformation?',
    lesson:
      'Develop turns your brand promise into tangible value: physical and digital products, courses, booking services, asset tracking, and sovereign infrastructure (Google Workspace, Firebase, Cloudflare) free from lock-in.',
    checklist: Object.freeze([
      'Connect sovereign infrastructure: Google Workspace Shared Drive, Firebase Auth/DB, and Cloudflare Pages.',
      'Build your Products, Courses (LMS), and Services with dedicated detail pages and clean inventory.',
      'Track hardware, software licenses, and company resources in the Asset Tracker and enable only needed Modules.',
    ]),
    adminTabs: Object.freeze(['products', 'assets', 'workspace', 'config', 'plugins']),
    studioViews: Object.freeze(['assetsstore', 'integrations', 'sitevault', 'settings']),
    managerViews: Object.freeze(['cloud', 'domains', 'secrets', 'assetsstore', 'integrations']),
  }),
  Object.freeze({
    index: 4,
    code: 'D4',
    id: 'deliver',
    name: 'Deliver',
    label: 'D4 · Deliver',
    tagline: 'Distribution, logistics, and strategy.',
    icon: '🚀',
    color: '#34D399',
    badgeBg: 'rgba(52, 211, 153, 0.15)',
    summary:
      'Move offers into customers’ hands seamlessly via checkout, fulfillment, funnels, events, CRM, and omni-channel distribution.',
    keyQuestion:
      'How effortlessly do prospects discover us, buy from us, receive fulfillment, and stay engaged across every channel?',
    lesson:
      'Great products stall without distribution and logistics. Deliver unifies Stripe/Crypto checkout, Printful/QPMN/Drive fulfillment, live events, CRM pipelines, email workflows, and automated social publishing into one engine.',
    checklist: Object.freeze([
      'Wire Stripe / Crypto checkout and automated fulfillment (Drive Storefront, Printful, QPMN, shipping).',
      'Capture inbound leads in Leads Inbox and advance opportunities through the visual Sales Pipeline.',
      'Run Events, Email Marketing sequences, AI Copilot bookings, and scheduled omni-channel social posts.',
    ]),
    adminTabs: Object.freeze(['events', 'leads', 'crm', 'marketing', 'studio-growth', 'chatbot']),
    studioViews: Object.freeze(['leads', 'crm', 'channels', 'scheduler', 'growth']),
    managerViews: Object.freeze(['leadnet', 'crm', 'qpmn', 'growth', 'broadcast']),
  }),
  Object.freeze({
    index: 5,
    code: 'D5',
    id: 'dominate',
    name: 'Dominate',
    label: 'D5 · Dominate',
    tagline: 'Reporting, feedback, and scaling.',
    icon: '👑',
    color: '#F472B6',
    badgeBg: 'rgba(244, 114, 182, 0.15)',
    summary:
      'Compound momentum through live reporting, customer feedback, financial discipline, delegation, AI COO audits, and scaling.',
    keyQuestion:
      'What do our numbers, audits, and customer feedback reveal—and how do we delegate, optimize, and scale what works?',
    lesson:
      'Domination is disciplined compounding. Measure real performance with GA4, Search Console, Site & Security Audits, and P&L reporting—then act on feedback, delegate to VAs and Gemini Spark COO, and multiply reach via Affiliates & Partners.',
    checklist: Object.freeze([
      'Monitor SEO Telemetry, GA4/Search Console insights, Performance Audits, and Security Scans.',
      'Track revenue, expenses, royalties, service quotas, and automated Wise contractor payroll in Finances.',
      'Act on customer feedback, run Gemini Spark COO shift audits, and scale through VAs & approved Affiliates.',
    ]),
    adminTabs: Object.freeze(['seo', 'performance', 'finances', 'users', 'vas', 'spark', 'security', 'support']),
    studioViews: Object.freeze(['audits', 'google', 'operations', 'billing', 'partner', 'support']),
    managerViews: Object.freeze(['analytics', 'audits', 'google', 'operations', 'billing', 'support']),
  }),
]);

export const FIVE_D_BY_ID = Object.freeze(
  FIVE_D_PILLARS.reduce((acc, pillar) => {
    acc[pillar.id] = pillar;
    acc[pillar.code.toLowerCase()] = pillar;
    return acc;
  }, {})
);

export function getPillar(idOrCode) {
  if (!idOrCode) return FIVE_D_PILLARS[0];
  return FIVE_D_BY_ID[String(idOrCode).toLowerCase()] || FIVE_D_PILLARS[0];
}

export function getPillarForAdminTab(tabId) {
  const key = String(tabId || '').toLowerCase();
  return FIVE_D_PILLARS.find((p) => p.adminTabs.includes(key)) || FIVE_D_PILLARS[0];
}

export function getPillarForStudioView(viewId) {
  const key = String(viewId || '').toLowerCase();
  return FIVE_D_PILLARS.find((p) => p.studioViews.includes(key)) || FIVE_D_PILLARS[0];
}

export function getPillarForManagerView(viewId) {
  const key = String(viewId || '').toLowerCase();
  return FIVE_D_PILLARS.find((p) => p.managerViews.includes(key)) || FIVE_D_PILLARS[0];
}

function ratioPct(passed, total) {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((passed / total) * 100)));
}

function statusFromScore(score) {
  if (score >= 75) return 'ready';
  if (score >= 35) return 'in-progress';
  return 'needs-focus';
}

/**
 * Evaluates a single site's maturity across all 5D pillars.
 * Accepts flexible shapes from:
 *   - Foundation Core `/admin` (`{ config, stats }`)
 *   - Foundation Studio (`{ workspace, vaultSummary, webStatus, posts, channelStats }`)
 *   - Foundation Manager (`{ site, health }`)
 */
export function evaluateSite5DReadiness(input = {}) {
  const cfg = input.config || {};
  const ws = input.workspace || input.site || {};
  const health = input.health || input.webStatus?.serverHealth || cfg.serverHealth || {};
  const vault = input.vaultSummary || {};
  const posts = Array.isArray(input.posts) ? input.posts : [];
  const caps = ws.capabilities || cfg.features || {};

  const siteTitle = String(cfg.siteTitle || ws.name || '').trim();
  const isCustomBrand = Boolean(siteTitle && !/^Foundation(\s+Framework|\s+HQ)?$/i.test(siteTitle));
  const hasDomain = Boolean(
    (cfg.siteDomain && !/example\.com|yourdomain\.com/i.test(cfg.siteDomain)) ||
      (ws.siteUrl && !/example\.com|yourdomain\.com/i.test(ws.siteUrl))
  );
  const hasBizProfile = Boolean(
    cfg.businessProfile?.legalName ||
      cfg.businessProfile?.dba ||
      cfg.businessProfile?.mission ||
      cfg.foundationWorksheet?.purpose ||
      ws.clientName ||
      ws.clientEmail
  );
  const hasTaglineOrBio = Boolean(
    (cfg.siteTagline && cfg.siteTagline !== 'A zero-build web framework') ||
      cfg.authorProfile?.bio ||
      ws.tagline
  );

  // D1 · Direction
  const d1Checks = [
    { label: 'Brand / Organization identity set', ok: isCustomBrand },
    { label: 'Mission, purpose, or business profile captured', ok: hasBizProfile },
    { label: 'Tagline, founder voice, or domain anchored', ok: hasTaglineOrBio || hasDomain },
  ];

  // D2 · Design
  const hasBrandTheme = Boolean(
    cfg.theme?.colors?.primary ||
      cfg.brandGuide?.archetype ||
      cfg.siteLogo?.src ||
      (ws.accentColor && /^#[0-9a-f]{6}$/i.test(ws.accentColor))
  );
  const hasPagesOrRepo = Boolean(
    ws.localRepoPath ||
      cfg.siteHeroBannerUrl ||
      cfg.sectionWizards?.section1 ||
      input.stats?.customPages > 0 ||
      hasDomain
  );
  const hasMediaOrCulture = Boolean(
    health.r2 ||
      health.r2Enabled ||
      vault.R2_PUBLIC_BASE_URL?.configured ||
      cfg.media?.radioStreamUrl ||
      caps.podcast ||
      caps.videoPortal
  );
  const d2Checks = [
    { label: 'Brand theme, colors, or logo configured', ok: hasBrandTheme },
    { label: 'Site packaging & pages live', ok: hasPagesOrRepo },
    { label: 'Media & cultural channels active', ok: hasMediaOrCulture },
  ];

  // D3 · Develop
  const hasWorkspace = Boolean(
    health.googleOAuth ||
      health.workspaceReady ||
      vault.GOOGLE_CLIENT_ID?.configured ||
      cfg.google?.clientId
  );
  const hasFirebase = Boolean(
    health.firebase ||
      (vault.FIREBASE_PROJECT_ID?.configured && vault.FIREBASE_API_KEY?.configured) ||
      (cfg.firebase?.projectId && cfg.firebase?.projectId !== 'YOUR_PROJECT_ID')
  );
  const hasCloudOrDeploy = Boolean(
    vault.CLOUDFLARE_API_TOKEN?.configured ||
      ws.cloudflareProjectName ||
      cfg.cloudflare?.projectName ||
      health.online ||
      input.webStatus?.isInstalled ||
      cfg.isInstalled
  );
  const hasOfferings = Boolean(
    caps.shop !== false || caps.education || caps.events || input.stats?.products > 0 || hasCloudOrDeploy
  );
  const d3Checks = [
    { label: 'Google Workspace Drive & Sheets connected', ok: hasWorkspace },
    { label: 'Firebase Auth & live database active', ok: hasFirebase },
    { label: 'Cloudflare hosting & zero-build core deployed', ok: hasCloudOrDeploy },
    { label: 'Products, services, or course modules enabled', ok: hasOfferings },
  ];

  // D4 · Deliver
  const hasPayments = Boolean(
    health.payments ||
      vault.STRIPE_PUBLISHABLE_KEY?.configured ||
      vault.STRIPE_SECRET_KEY?.configured ||
      cfg.stripe?.publishableKey
  );
  const hasEmailOrCrm = Boolean(
    health.email ||
      vault.RESEND_API_KEY?.configured ||
      caps.marketingWorkflows !== false ||
      input.stats?.leads > 0 ||
      input.stats?.deals > 0
  );
  const hasDistribution = Boolean(
    posts.length > 0 ||
      ws.environmentStage === 'live' ||
      ws.environmentStage === 'prod' ||
      Object.values(input.channelStats?.channels || {}).some((c) => c?.connected) ||
      caps.events
  );
  const d4Checks = [
    { label: 'Stripe / Crypto checkout & fulfillment ready', ok: hasPayments },
    { label: 'Email delivery, Leads Inbox & Sales Pipeline active', ok: hasEmailOrCrm },
    { label: 'Live distribution channels or social queue active', ok: hasDistribution },
  ];

  // D5 · Dominate
  const hasAnalytics = Boolean(
    cfg.analytics?.googleAnalyticsId ||
      cfg.thirdParty?.ga4PropertyId ||
      vault.GA4_MEASUREMENT_ID?.configured ||
      vault.GSC_SITE_URL?.configured ||
      health.analytics
  );
  const hasSecurityOrAudits = Boolean(
    health.security ||
      vault.VIRUSTOTAL_API_KEY?.configured ||
      vault.PAGESPEED_API_KEY?.configured ||
      cfg.security?.zapApiUrl ||
      health.online
  );
  const hasScalingOps = Boolean(
    cfg.wise?.profileId ||
      vault.GEMINI_API_KEY?.configured ||
      caps.aiSparkAgent ||
      caps.vaHub ||
      ws.environmentStage === 'live'
  );
  const d5Checks = [
    { label: 'GA4 / Search Console & SEO reporting configured', ok: hasAnalytics },
    { label: 'Site performance & security audits active', ok: hasSecurityOrAudits },
    { label: 'AI COO, payroll/VA delegation, or scaling tier ready', ok: hasScalingOps },
  ];

  const checkMap = {
    direction: d1Checks,
    design: d2Checks,
    develop: d3Checks,
    deliver: d4Checks,
    dominate: d5Checks,
  };

  const pillars = FIVE_D_PILLARS.map((p) => {
    const checks = checkMap[p.id] || [];
    const doneCount = checks.filter((c) => c.ok).length;
    const score = ratioPct(doneCount, checks.length);
    const nextItem = checks.find((c) => !c.ok)?.label || `All ${p.label} essentials active — keep compounding.`;
    return {
      ...p,
      score,
      doneCount,
      totalCount: checks.length,
      status: statusFromScore(score),
      checks,
      nextAction: nextItem,
    };
  });

  const overallScore = Math.round(pillars.reduce((sum, p) => sum + p.score, 0) / pillars.length);
  const nextFocus =
    pillars.find((p) => p.status === 'needs-focus') ||
    pillars.find((p) => p.status === 'in-progress') ||
    pillars[pillars.length - 1];

  const highestActive = [...pillars].reverse().find((p) => p.score >= 50) || pillars[0];

  return {
    version: FIVE_D_VERSION,
    overallScore,
    currentStage: highestActive,
    nextFocus,
    pillars,
  };
}

/**
 * Evaluates fleet-wide 5D maturity for Foundation Manager across all registered sites.
 */
export function evaluateFleet5DReadiness(sites = [], healthById = new Map()) {
  const list = Array.isArray(sites) ? sites : [];
  const perSite = list.map((site) => {
    const health = healthById instanceof Map ? healthById.get(site.id) : healthById?.[site.id];
    const evalRes = evaluateSite5DReadiness({ site, health });
    return { siteId: site.id, siteName: site.name || site.id, ownedByAgency: Boolean(site.ownedByAgency), ...evalRes };
  });

  const pillarAverages = FIVE_D_PILLARS.map((p) => {
    const avg = perSite.length
      ? Math.round(perSite.reduce((sum, s) => sum + (s.pillars.find((x) => x.id === p.id)?.score || 0), 0) / perSite.length)
      : 0;
    const needsAttention = perSite.filter((s) => (s.pillars.find((x) => x.id === p.id)?.score || 0) < 67);
    return {
      ...p,
      avgScore: avg,
      status: statusFromScore(avg),
      sitesNeedingFocus: needsAttention.map((s) => ({ siteId: s.siteId, siteName: s.siteName, score: s.pillars.find((x) => x.id === p.id)?.score || 0 })),
    };
  });

  const fleetOverallScore = perSite.length
    ? Math.round(perSite.reduce((sum, s) => sum + s.overallScore, 0) / perSite.length)
    : 0;

  return {
    version: FIVE_D_VERSION,
    totalSites: perSite.length,
    fleetOverallScore,
    pillarAverages,
    perSite,
  };
}

/**
 * Canonical compact 5D context block for AI agents (Spark COO, AI Writer, Admin Copilot).
 */
export function build5DAiPromptBlock() {
  const lines = FIVE_D_PILLARS.map((p) => `- ${p.code} ${p.name}: ${p.tagline} (${p.summary})`);
  return [
    'FOUNDATION 5D BUSINESS STRUCTURE (Always align strategy, audits, copy, and recommendations to these 5 pillars in order):',
    ...lines,
  ].join('\n');
}
