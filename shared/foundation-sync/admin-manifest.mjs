/**
 * shared/foundation-sync/admin-manifest.mjs
 *
 * SINGLE SOURCE OF TRUTH shared bidirectionally across:
 *   - Foundation Core (`earlalex/foundation` — Web /admin + /api/studio-sync)
 *   - Foundation Studio (`earlalex/foundation-studio` — Client Desktop App)
 *   - Foundation Manager (`earlalex/foundation-manager` — Owner/Agency Control Plane)
 *
 * Edit this file in ANY of the 3 repos and run `npm run sync:ecosystem` (or click
 * "Sync Core <-> Studio" in Foundation Manager) to propagate updates in both directions.
 */

export const SYNC_SCHEMA_VERSION = '2.6.0';

/**
 * Canonical Admin Command Center modules aligned to the 5D Business Structure:
 *   D1 · Direction (Mission, values, and purpose)
 *   D2 · Design    (Branding, packaging, and culture)
 *   D3 · Develop   (Product, service, and technology)
 *   D4 · Deliver   (Distribution, logistics, and strategy)
 *   D5 · Dominate  (Reporting, feedback, and scaling)
 *
 * Foundation Studio fetches this live from `<siteUrl>/api/studio-sync?action=manifest`
 * so whenever a new tab/module is added to Foundation Core's `/admin`, every client's
 * Foundation Studio receives the new tab automatically without reinstalling the app.
 */
export const ADMIN_MODULES = [
  // D1 · Direction — Mission, values, and purpose
  { id: 'business', label: 'Business & Legal', icon: '🏢', pillar: 'direction', group: 'D1 · Direction', path: '/admin#tab=business', editorForbidden: true },
  { id: 'profile', label: 'Public Profile', icon: '🪪', pillar: 'direction', group: 'D1 · Direction', path: '/admin#tab=profile', editorForbidden: false },
  { id: 'kanban', label: 'Kanban Task Board', icon: '📋', pillar: 'direction', group: 'D1 · Direction', path: '/admin#tab=kanban', editorForbidden: false },

  // D2 · Design — Branding, packaging, and culture
  { id: 'site', label: 'Site & Brand', icon: '🎨', pillar: 'design', group: 'D2 · Design', path: '/admin#tab=site', editorForbidden: true },
  { id: 'pages', label: 'Page Creator', icon: '📄', pillar: 'design', group: 'D2 · Design', path: '/admin#tab=pages', editorForbidden: false },
  { id: 'cms', label: 'CMS Publisher', icon: '✍️', pillar: 'design', group: 'D2 · Design', path: '/admin#tab=cms', editorForbidden: false },
  { id: 'media', label: 'Media, Social Feeds & Radio', icon: '🎬', pillar: 'design', group: 'D2 · Design', path: '/admin#tab=media', editorForbidden: false, endpoints: ['/api/social-feeds', '/api/video-meta', '/api/live-access', '/api/drive-upload', '/api/social-publish'] },

  // D3 · Develop — Product, service, and technology
  { id: 'products', label: 'Products, Orders & POD', icon: '🛒', pillar: 'develop', group: 'D3 · Develop', path: '/admin#tab=products', featureFlag: 'shop', editorForbidden: true, endpoints: ['/api/orders', '/api/drive-products', '/api/printful-fulfillment', '/api/printify-fulfillment', '/api/qpmn-fulfillment'] },
  { id: 'assets', label: 'Asset Tracker', icon: '📦', pillar: 'develop', group: 'D3 · Develop', path: '/admin#tab=assets', editorForbidden: false },
  { id: 'workspace', label: 'Google Workspace Suite', icon: '☁️', pillar: 'develop', group: 'D3 · Develop', path: '/admin#tab=workspace', editorForbidden: false },
  { id: 'config', label: 'API Keys & Cloud', icon: '🔑', pillar: 'develop', group: 'D3 · Develop', path: '/admin#tab=config', editorForbidden: true },
  { id: 'plugins', label: 'Extensions & Modules', icon: '🧩', pillar: 'develop', group: 'D3 · Develop', path: '/admin#tab=plugins', editorForbidden: true },

  // D4 · Deliver — Distribution, logistics, and strategy
  { id: 'events', label: 'Event Operations', icon: '🎟️', pillar: 'deliver', group: 'D4 · Deliver', path: '/admin#tab=events', featureFlag: 'events', editorForbidden: false },
  { id: 'leads', label: 'Leads Inbox', icon: '📥', pillar: 'deliver', group: 'D4 · Deliver', path: '/admin#tab=leads', editorForbidden: false },
  { id: 'crm', label: 'Sales Pipeline', icon: '💼', pillar: 'deliver', group: 'D4 · Deliver', path: '/admin#tab=crm', editorForbidden: false },
  { id: 'marketing', label: 'Email Marketing', icon: '📣', pillar: 'deliver', group: 'D4 · Deliver', path: '/admin#tab=marketing', featureFlag: 'marketingWorkflows', editorForbidden: false },
  { id: 'studio-growth', label: 'Studio & Growth Sync', icon: '🔀', pillar: 'deliver', group: 'D4 · Deliver', path: '/admin#tab=studio-growth', editorForbidden: false },
  { id: 'chatbot', label: 'AI Copilot', icon: '🤖', pillar: 'deliver', group: 'D4 · Deliver', path: '/admin#tab=chatbot', featureFlag: 'chatWidget', editorForbidden: false },

  // D5 · Dominate — Reporting, feedback, and scaling
  { id: 'seo', label: 'SEO & Site Analytics', icon: '📈', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=seo', editorForbidden: true },
  { id: 'performance', label: 'Performance Audits', icon: '⚡', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=performance', editorForbidden: false },
  { id: 'finances', label: 'Finances & Payroll', icon: '💰', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=finances', editorForbidden: true },
  { id: 'users', label: 'Users & Affiliates', icon: '👥', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=users', editorForbidden: true },
  { id: 'vas', label: 'VA Management', icon: '🤝', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=vas', featureFlag: 'vaHub', editorForbidden: true },
  { id: 'spark', label: 'Gemini Spark (COO)', icon: '✨', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=spark', featureFlag: 'aiSparkAgent', editorForbidden: true },
  { id: 'security', label: 'Security Scanner', icon: '🛡️', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=security', featureFlag: 'securityScanners', editorForbidden: true },
  { id: 'support', label: 'Support Tickets', icon: '🎫', pillar: 'dominate', group: 'D5 · Dominate', path: '/admin#tab=support', editorForbidden: false },
];

/**
 * Canonical Visual Funnel Funnel Node Catalog shared by Web /admin, Foundation Studio, and Foundation Manager.
 */
export const SHARED_SEQUENCE_NODE_CATALOG = [
  { type: 'trigger_signup', category: 'trigger', icon: '⚡', label: 'Trigger: Email / Lead Capture', color: '#2CE6E6', defaultConfig: { source: 'website_form', segment: 'all' } },
  { type: 'trigger_tag', category: 'trigger', icon: '🏷️', label: 'Trigger: Tag or Tier Applied', color: '#2CE6E6', defaultConfig: { tag: 'kickstarter_vip' } },
  { type: 'wait_delay', category: 'flow', icon: '⏱️', label: 'Wait / Delay Step', color: '#F2B84B', defaultConfig: { duration: 24, unit: 'hours' } },
  { type: 'condition_branch', category: 'logic', icon: '🔀', label: 'IF / ELSE Branch Condition', color: '#A78BFA', defaultConfig: { field: 'leadScore', operator: '>=', value: '30' } },
  { type: 'send_email', category: 'action', icon: '📧', label: 'Send Email (/api/send-email)', color: '#34D399', defaultConfig: { subject: 'Welcome to our universe', body: 'Hi {{name}}, explore {{siteUrl}}', targetUrl: '' } },
  { type: 'funnel_redirect', category: 'action', icon: '🎯', label: 'Route Lead to Child-Site Funnel', color: '#38BDF8', defaultConfig: { targetSiteId: '', landingPath: '/', utmCampaign: 'funnel_seq' } },
  { type: 'webhook_post', category: 'action', icon: '🪝', label: 'Fire Webhook / Workspace Script', color: '#FB923C', defaultConfig: { url: '', event: 'sequence_step' } },
  { type: 'cms_notify', category: 'action', icon: '🔔', label: 'Publish CMS / Admin Alert', color: '#F472B6', defaultConfig: { title: 'Lead milestone reached', body: '' } },
  { type: 'stage_social', category: 'action', icon: '🚀', label: 'Queue Social Follow-Up Post', color: '#60A5FA', defaultConfig: { platform: 'all', title: 'Funnel campaign drop', caption: '' } },
  { type: 'score_update', category: 'logic', icon: '📈', label: 'Update Lead Score / Tag', color: '#FBBF24', defaultConfig: { delta: 20, addTag: 'engaged' } },
];

/**
 * Pure helper to merge remote and local Studio <-> Admin sync states safely (newest-wins per item ID).
 */
export function mergeSyncState(localState = {}, remoteState = {}) {
  const mergeById = (a = [], b = []) => {
    const map = new Map();
    for (const item of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
      if (!item || typeof item !== 'object') continue;
      const key = item.id || item.seed || JSON.stringify(item);
      const prev = map.get(key);
      const prevTs = Date.parse(prev?.updatedAt || prev?.savedAt || prev?.createdAt || 0) || 0;
      const curTs = Date.parse(item.updatedAt || item.savedAt || item.createdAt || 0) || 0;
      if (!prev || curTs >= prevTs) map.set(key, item);
    }
    return Array.from(map.values());
  };

  return {
    schemaVersion: SYNC_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    sequences: mergeById(localState.sequences, remoteState.sequences),
    backlinks: mergeById(localState.backlinks, remoteState.backlinks),
    savedKeywords: mergeById(localState.savedKeywords, remoteState.savedKeywords),
    socialQueue: mergeById(localState.socialQueue, remoteState.socialQueue),
    siteTiers: { ...(localState.siteTiers || {}), ...(remoteState.siteTiers || {}) },
  };
}

/**
 * Filters ADMIN_MODULES for a given role + feature toggles.
 */
export function getVisibleAdminModules({ role = 'admin', features = {} } = {}) {
  const isEditor = role === 'editor';
  return ADMIN_MODULES.filter((mod) => {
    if (isEditor && mod.editorForbidden) return false;
    if (mod.featureFlag && features[mod.featureFlag] === false) return false;
    return true;
  });
}
