/**
 * shared/foundation-sync/support-tickets.mjs
 *
 * Universal Client Support Ticketing, Email Alerting & AI Helper Assignment Engine.
 * Shared bidirectionally across:
 *   - Foundation Core    (`foundation-main` — `/api/support-tickets` & `/admin#tab=support`)
 *   - Foundation Studio  (`foundation-studio` — Client Desktop Support Desk)
 *   - Foundation Manager (`foundation-manager` — Agency Support Desk, Alerts & AI Helpers)
 */

export const SUPPORT_TICKETS_VERSION = '1.0.0';

export const SUPPORT_TICKET_CATEGORIES = Object.freeze([
  { id: 'bug', label: 'Bug / Something Broken', icon: '🐛', defaultHelper: 'spark-support', pillar: 'develop' },
  { id: 'domain_dns', label: 'Domain, DNS & SSL', icon: '🌐', defaultHelper: 'cloud-engineer', pillar: 'develop' },
  { id: 'integrations_keys', label: 'API Keys, Email & Integrations', icon: '🔑', defaultHelper: 'cloud-engineer', pillar: 'develop' },
  { id: 'billing', label: 'Stripe, Shop & Billing', icon: '💳', defaultHelper: 'commerce-ai', pillar: 'deliver' },
  { id: 'design_content', label: 'Design, Pages & Content', icon: '🎨', defaultHelper: 'growth-5d-ai', pillar: 'design' },
  { id: 'growth_seo', label: 'SEO, Analytics & Funnels', icon: '📈', defaultHelper: 'growth-5d-ai', pillar: 'dominate' },
  { id: 'feature_request', label: 'Feature Request / Upgrade', icon: '✨', defaultHelper: 'growth-5d-ai', pillar: 'direction' },
  { id: 'urgent_outage', label: 'Urgent Site Outage', icon: '🚨', defaultHelper: 'cloud-engineer', pillar: 'dominate' },
  { id: 'general', label: 'General Question / Walkthrough', icon: '💬', defaultHelper: 'spark-support', pillar: 'direction' },
]);

export const SUPPORT_TICKET_PRIORITIES = Object.freeze([
  { id: 'low', label: 'Low', color: '#94A3B8', weight: 1 },
  { id: 'normal', label: 'Normal', color: '#38BDF8', weight: 2 },
  { id: 'high', label: 'High', color: '#F59E0B', weight: 3 },
  { id: 'urgent', label: 'Urgent', color: '#F87171', weight: 4 },
]);

export const SUPPORT_TICKET_STATUSES = Object.freeze([
  { id: 'open', label: 'Open (New)', color: '#F87171' },
  { id: 'in_progress', label: 'In Progress', color: '#38BDF8' },
  { id: 'ai_assigned', label: 'AI Helper Working', color: '#A78BFA' },
  { id: 'waiting_client', label: 'Waiting on Client', color: '#FBBF24' },
  { id: 'resolved', label: 'Resolved', color: '#34D399' },
  { id: 'closed', label: 'Closed', color: '#64748B' },
]);

export const AI_HELPER_PROFILES = Object.freeze([
  {
    id: 'spark-support',
    name: 'Spark Support Specialist',
    icon: '✨',
    specialty: 'General troubleshooting, onboarding walkthroughs, Foundation Studio guidance & client replies',
    systemFocus:
      'Diagnose client issues clearly with empathy, verify Foundation Studio / Web Admin steps, and draft a concise, reassuring client-ready reply.',
  },
  {
    id: 'cloud-engineer',
    name: 'Cloud & DNS AI Engineer',
    icon: '☁️',
    specialty: 'Cloudflare Pages, NameSilo/Spaceship DNS, MX/SPF/DKIM email preservation, R2 buckets, Firebase Auth & API keys',
    systemFocus:
      'Inspect DNS records, Cloudflare Pages environment variables, /api/public-config readiness, Firebase Auth/Firestore rules, and Google Workspace OAuth/MX preservation.',
  },
  {
    id: 'commerce-ai',
    name: 'Payments & Storefront AI',
    icon: '💳',
    specialty: 'Stripe Live checkout, webhooks, Printful/Printify/QPMN POD fulfillment, product detail routes & invoicing',
    systemFocus:
      'Audit Stripe keys/webhooks, product detail page generation, Drive storefront sync, and Printful/QPMN order routing.',
  },
  {
    id: 'growth-5d-ai',
    name: '5D Growth & Brand Strategist',
    icon: '🧭',
    specialty: '5D Business Structure (Direction → Design → Develop → Deliver → Dominate), SEO, GA4/GSC, CRM & brand polish',
    systemFocus:
      'Align site messaging, design polish, SEO/GA4 telemetry, and lead funnels to the 5D Business Structure without jargon.',
  },
]);

const VALID_CATEGORIES = new Set(SUPPORT_TICKET_CATEGORIES.map((c) => c.id));
const VALID_PRIORITIES = new Set(SUPPORT_TICKET_PRIORITIES.map((p) => p.id));
const VALID_STATUSES = new Set(SUPPORT_TICKET_STATUSES.map((s) => s.id));

function cleanStr(val, maxLen = 4000) {
  return String(val ?? '').trim().slice(0, maxLen);
}

export function generateTicketId(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
  return `TKT-${y}${m}${d}-${rand}`;
}

export function recommendAiHelper(ticket = {}) {
  const cat = SUPPORT_TICKET_CATEGORIES.find((c) => c.id === ticket.category);
  const hay = `${ticket.subject || ''} ${ticket.description || ''}`.toLowerCase();
  if (/dns|mx|nameserver|cloudflare|ssl|domain|r2|firebase|oauth|api key|public-config|outage|500|502|down/i.test(hay)) {
    return AI_HELPER_PROFILES.find((h) => h.id === 'cloud-engineer');
  }
  if (/stripe|checkout|payment|webhook|invoice|product|shop|printful|printify|qpmn|order|refund/i.test(hay)) {
    return AI_HELPER_PROFILES.find((h) => h.id === 'commerce-ai');
  }
  if (/seo|ga4|analytics|design|logo|page|funnel|lead|5d|copy|branding/i.test(hay)) {
    return AI_HELPER_PROFILES.find((h) => h.id === 'growth-5d-ai');
  }
  const helperId = cat?.defaultHelper || 'spark-support';
  return AI_HELPER_PROFILES.find((h) => h.id === helperId) || AI_HELPER_PROFILES[0];
}

export function normalizeSupportTicket(raw = {}) {
  const nowIso = new Date().toISOString();
  const category = VALID_CATEGORIES.has(raw.category) ? raw.category : 'general';
  const priority = VALID_PRIORITIES.has(raw.priority) ? raw.priority : 'normal';
  const status = VALID_STATUSES.has(raw.status) ? raw.status : 'open';
  const catMeta = SUPPORT_TICKET_CATEGORIES.find((c) => c.id === category) || SUPPORT_TICKET_CATEGORIES[8];

  const messages = Array.isArray(raw.messages)
    ? raw.messages
        .filter((m) => m && cleanStr(m.body, 8000))
        .map((m, idx) => ({
          id: cleanStr(m.id, 64) || `msg_${idx + 1}`,
          authorRole: ['client', 'agency', 'ai_helper', 'system'].includes(m.authorRole) ? m.authorRole : 'client',
          authorName: cleanStr(m.authorName || (m.authorRole === 'agency' ? 'Agency Support' : 'Client'), 120),
          body: cleanStr(m.body, 8000),
          createdAt: cleanStr(m.createdAt, 64) || nowIso,
          internal: Boolean(m.internal),
          aiHelperId: m.aiHelperId ? cleanStr(m.aiHelperId, 64) : null,
        }))
    : [];

  return {
    id: cleanStr(raw.id, 48) || generateTicketId(),
    siteId: cleanStr(raw.siteId, 120) || 'default-site',
    siteName: cleanStr(raw.siteName, 160) || cleanStr(raw.siteId, 120) || 'Foundation Site',
    siteUrl: cleanStr(raw.siteUrl, 300),
    clientName: cleanStr(raw.clientName, 140) || 'Client',
    clientEmail: cleanStr(raw.clientEmail, 180).toLowerCase(),
    subject: cleanStr(raw.subject, 220) || 'Support Request',
    description: cleanStr(raw.description, 8000),
    category,
    priority,
    status,
    fiveDPillar: cleanStr(raw.fiveDPillar, 40) || catMeta.pillar || 'direction',
    source: cleanStr(raw.source, 64) || 'web_admin',
    diagnostics: raw.diagnostics && typeof raw.diagnostics === 'object' ? raw.diagnostics : {},
    assignedTo: raw.assignedTo === 'ai_helper' ? 'ai_helper' : 'owner',
    aiHelperId: raw.aiHelperId ? cleanStr(raw.aiHelperId, 64) : null,
    aiResolution: raw.aiResolution && typeof raw.aiResolution === 'object' ? raw.aiResolution : null,
    internalNotes: cleanStr(raw.internalNotes, 4000),
    readByAgency: Boolean(raw.readByAgency),
    emailAlertSent: Boolean(raw.emailAlertSent),
    emailAlertProvider: cleanStr(raw.emailAlertProvider, 80),
    agencyAlertedAt: raw.agencyAlertedAt || null,
    createdAt: cleanStr(raw.createdAt, 64) || nowIso,
    updatedAt: cleanStr(raw.updatedAt, 64) || nowIso,
    resolvedAt: raw.resolvedAt || null,
    messages,
  };
}

export function createSupportTicket(input = {}) {
  const nowIso = new Date().toISOString();
  const desc = cleanStr(input.description, 8000);
  const base = normalizeSupportTicket({
    ...input,
    id: input.id || generateTicketId(),
    status: input.status || 'open',
    readByAgency: Boolean(input.readByAgency),
    createdAt: nowIso,
    updatedAt: nowIso,
    messages:
      Array.isArray(input.messages) && input.messages.length
        ? input.messages
        : desc
          ? [
              {
                id: `msg_${Date.now()}_init`,
                authorRole: 'client',
                authorName: cleanStr(input.clientName || input.clientEmail || 'Client', 120),
                body: desc,
                createdAt: nowIso,
                internal: false,
              },
            ]
          : [],
  });
  return base;
}

export function mergeTicketLists(localList = [], remoteList = []) {
  const byId = new Map();
  for (const t of [...(Array.isArray(localList) ? localList : []), ...(Array.isArray(remoteList) ? remoteList : [])]) {
    if (!t || !t.id) continue;
    const norm = normalizeSupportTicket(t);
    const prev = byId.get(norm.id);
    if (!prev) {
      byId.set(norm.id, norm);
      continue;
    }
    const prevTs = Date.parse(prev.updatedAt || prev.createdAt || 0) || 0;
    const curTs = Date.parse(norm.updatedAt || norm.createdAt || 0) || 0;
    const winner = curTs >= prevTs ? norm : prev;
    const loser = curTs >= prevTs ? prev : norm;

    // Merge unique messages by id preserving chronological order
    const msgMap = new Map();
    for (const m of [...(loser.messages || []), ...(winner.messages || [])]) {
      if (m && m.id) msgMap.set(m.id, m);
    }
    const mergedMessages = Array.from(msgMap.values()).sort(
      (a, b) => (Date.parse(a.createdAt || 0) || 0) - (Date.parse(b.createdAt || 0) || 0)
    );

    byId.set(norm.id, {
      ...loser,
      ...winner,
      readByAgency: Boolean(prev.readByAgency && norm.readByAgency) || (prev.readByAgency && mergedMessages.length === (prev.messages || []).length),
      emailAlertSent: Boolean(prev.emailAlertSent || norm.emailAlertSent),
      aiResolution: winner.aiResolution || loser.aiResolution || null,
      internalNotes: winner.internalNotes || loser.internalNotes || '',
      messages: mergedMessages,
    });
  }

  return Array.from(byId.values()).sort(
    (a, b) => (Date.parse(b.updatedAt || b.createdAt || 0) || 0) - (Date.parse(a.updatedAt || a.createdAt || 0) || 0)
  );
}

export function computeTicketCounts(tickets = []) {
  const list = Array.isArray(tickets) ? tickets : [];
  let open = 0;
  let unread = 0;
  let aiAssigned = 0;
  let waitingClient = 0;
  let resolved = 0;
  let urgent = 0;
  for (const t of list) {
    if (['open', 'in_progress', 'ai_assigned'].includes(t.status)) open++;
    if (!t.readByAgency && !['resolved', 'closed'].includes(t.status)) unread++;
    if (t.assignedTo === 'ai_helper' || t.status === 'ai_assigned') aiAssigned++;
    if (t.status === 'waiting_client') waitingClient++;
    if (t.status === 'resolved' || t.status === 'closed') resolved++;
    if (t.priority === 'urgent' && !['resolved', 'closed'].includes(t.status)) urgent++;
  }
  return { total: list.length, open, unread, aiAssigned, waitingClient, resolved, urgent };
}

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildTicketEmailAlertHtml(ticket, { agencyName = 'Foundation Agency' } = {}) {
  const t = normalizeSupportTicket(ticket);
  const prioTag = t.priority.toUpperCase();
  const recommended = recommendAiHelper(t);
  return {
    subject: `[${prioTag} Support Ticket ${t.id}] ${t.siteName} — ${t.subject}`,
    text: [
      `New Client Support Ticket (${t.id})`,
      `Priority: ${prioTag} | Category: ${t.category}`,
      `Site: ${t.siteName} (${t.siteUrl || t.siteId})`,
      `Client: ${t.clientName} <${t.clientEmail || 'no-email'}>`,
      `Subject: ${t.subject}`,
      '',
      t.description,
      '',
      `Recommended AI Helper in Foundation Manager: ${recommended.name}`,
      'Open Foundation Manager -> Client Support Desk to handle directly or assign to an AI Helper.',
    ].join('\n'),
    html: `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#0B0F15;color:#E8F0F8;border:1px solid #243244;border-radius:12px;overflow:hidden;">
        <div style="padding:18px 24px;background:linear-gradient(90deg,#101722,#1E1510);border-bottom:2px solid #F2B84B;">
          <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#F2B84B;font-weight:700;">${escHtml(agencyName)} · Client Support Alert</div>
          <h2 style="margin:6px 0 0;font-size:18px;color:#FFFFFF;">[${escHtml(prioTag)}] ${escHtml(t.subject)}</h2>
          <div style="margin-top:4px;font-size:12px;color:#9FB0C4;">Ticket ID: <strong>${escHtml(t.id)}</strong> · Site: <strong>${escHtml(t.siteName)}</strong></div>
        </div>
        <div style="padding:20px 24px;font-size:14px;line-height:1.6;">
          <div style="background:#111926;border:1px solid #223044;border-radius:8px;padding:12px 14px;margin-bottom:14px;font-size:13px;">
            <div><strong>Client:</strong> ${escHtml(t.clientName)} ${t.clientEmail ? `(&lt;${escHtml(t.clientEmail)}&gt;)` : ''}</div>
            <div><strong>Site URL:</strong> ${escHtml(t.siteUrl || t.siteId)}</div>
            <div><strong>Category:</strong> ${escHtml(t.category)} · <strong>Source:</strong> ${escHtml(t.source)}</div>
            <div><strong>Recommended AI Helper:</strong> ${escHtml(recommended.icon)} ${escHtml(recommended.name)}</div>
          </div>
          <div style="white-space:pre-wrap;background:#080C12;border-left:3px solid #2CE6E6;padding:14px 16px;border-radius:0 8px 8px 0;color:#DCE7F5;">${escHtml(t.description)}</div>
          <p style="margin-top:18px;font-size:13px;color:#9FB0C4;">
            Open <strong>Foundation Manager &rarr; Client Support Desk</strong> to respond directly or assign this ticket to <strong>${escHtml(recommended.name)}</strong>.
          </p>
        </div>
      </div>
    `,
  };
}

export function buildClientReplyEmailHtml(ticket, replyMessage, { agencyName = 'Foundation Support', fromAi = false } = {}) {
  const t = normalizeSupportTicket(ticket);
  return {
    subject: `Re: [${t.id}] ${t.subject} — ${t.siteName}`,
    text: `Hi ${t.clientName},\n\n${replyMessage}\n\n— ${fromAi ? `${agencyName} AI Support Assistant` : agencyName}\nTicket ID: ${t.id} | Status: ${t.status}`,
    html: `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:620px;margin:0 auto;background:#0B0F15;color:#E8F0F8;border:1px solid #243244;border-radius:12px;overflow:hidden;">
        <div style="padding:18px 24px;background:#101722;border-bottom:2px solid #2CE6E6;">
          <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#2CE6E6;font-weight:700;">${escHtml(agencyName)} · Ticket Update (${escHtml(t.id)})</div>
          <h2 style="margin:6px 0 0;font-size:17px;color:#FFFFFF;">${escHtml(t.subject)}</h2>
        </div>
        <div style="padding:20px 24px;font-size:14px;line-height:1.65;">
          <p style="margin-top:0;">Hi ${escHtml(t.clientName)},</p>
          <div style="white-space:pre-wrap;background:#111926;border:1px solid #223044;padding:14px 16px;border-radius:8px;color:#E8F0F8;">${escHtml(replyMessage)}</div>
          <p style="margin-top:16px;font-size:12.5px;color:#9FB0C4;">
            Status: <strong>${escHtml(t.status.replace(/_/g, ' ').toUpperCase())}</strong> · You can reply directly inside <strong>Foundation Studio &rarr; Support Desk</strong> or your website&rsquo;s <strong>/admin &rarr; Support Tickets</strong> tab.
          </p>
        </div>
      </div>
    `,
  };
}

/**
 * Built-in zero-key-resilient AI Helper analysis fallback when no paid LLM API key is configured
 * (or offline). Produces structured diagnosis, concrete remediation steps, and a warm client reply.
 */
export function buildDeterministicAiTicketAnalysis(ticket = {}, helper = null, siteContext = {}) {
  const t = normalizeSupportTicket(ticket);
  const chosen = helper || recommendAiHelper(t);
  const hay = `${t.subject} ${t.description} ${t.category}`.toLowerCase();
  const siteName = siteContext.name || t.siteName || 'your website';
  const siteUrl = siteContext.siteUrl || t.siteUrl || '';

  let diagnosis = `Reviewed ticket ${t.id} for ${siteName} under category "${t.category}" (5D Pillar: ${t.fiveDPillar.toUpperCase()}).`;
  let actionSteps = [
    `Verify live site health & /api/public-config on ${siteUrl || siteName}.`,
    'Check Foundation Studio Vault keys & Cloudflare Pages environment variables for any missing bindings.',
    'Confirm fix in Staging preview before promoting to Production.',
  ];
  let confidence = 0.82;
  let canAutoResolve = true;

  if (/dns|mx|domain|ssl|nameserver|cloudflare/i.test(hay)) {
    diagnosis = `DNS / Cloudflare Pages routing or SSL propagation issue detected on ${siteName}. Must preserve Google Workspace MX records during nameserver updates.`;
    actionSteps = [
      'Inspect active nameservers & CNAME/A records in Foundation Manager -> Domains & Cloudflare tab.',
      'Verify Google Workspace MX records (ASPMX.L.GOOGLE.COM / SMTP.GOOGLE.COM) remain intact before any DNS switch.',
      'Confirm Custom Domain attachment on the Cloudflare Pages project and re-check SSL certificate issuance.',
    ];
    confidence = 0.9;
  } else if (/stripe|checkout|payment|webhook|shop|product|detail|printful|qpmn/i.test(hay)) {
    diagnosis = `Storefront commerce / Stripe checkout or fulfillment configuration issue on ${siteName}.`;
    actionSteps = [
      'Verify STRIPE_PUBLISHABLE_KEY, STRIPE_SECRET_KEY (Live vs Test mode match), and STRIPE_WEBHOOK_SECRET in Foundation Studio Vault.',
      'Verify product detail route generation (/detail?id=<slug>) and test a checkout session end-to-end.',
      'Confirm Printful / Printify / QPMN store token if physical fulfillment is involved.',
    ];
    confidence = 0.88;
  } else if (/admin|login|password|firebase|auth|unlock|setup|wizard|key|token/i.test(hay)) {
    diagnosis = `Admin authentication or Foundation Studio Setup Wizard key-sync issue on ${siteName}.`;
    actionSteps = [
      `Inspect ${siteUrl ? `${siteUrl.replace(/\/+$/, '')}/api/public-config` : '/api/public-config'} to confirm isInstalled & unlockedAdmin flags.`,
      'Confirm Firebase Email/Password auth is enabled and the client email exists in Firebase Authentication -> Users.',
      'Re-run "Push Keys to Site" inside Foundation Studio -> Site Setup Wizard and refresh /admin.',
    ];
    confidence = 0.91;
  } else if (/outage|down|500|502|error|broken|crash/i.test(hay)) {
    diagnosis = `Potential production error or degraded endpoint reported on ${siteName} — requires live health scan and Cloudflare Functions log review.`;
    actionSteps = [
      'Run immediate Fleet Health Scan in Foundation Manager to check HTTP status and edge API reachability.',
      'Inspect latest Cloudflare Pages deployment & Functions logs for runtime exceptions or missing env secrets.',
      'Verify recent commit on prod branch and roll back or hotfix cleanly if needed.',
    ];
    confidence = 0.78;
    canAutoResolve = false;
  }

  const draftedReply = [
    `Thanks for reaching out about "${t.subject}" on ${siteName}!`,
    '',
    `I've reviewed your ticket (${t.id}) and identified the next steps:`,
    ...actionSteps.map((s, i) => `${i + 1}. ${s}`),
    '',
    siteUrl
      ? `We are actively tracking this against ${siteUrl}. Reply right here with any screenshots or details if you notice anything else, and we will confirm as soon as it is 100% verified.`
      : 'Reply right here with any screenshots or extra details, and we will confirm as soon as it is 100% verified.',
  ].join('\n');

  return {
    helperId: chosen.id,
    helperName: chosen.name,
    model: 'foundation-deterministic-helper',
    diagnosis,
    actionSteps,
    draftedReply,
    confidence,
    canAutoResolve,
    generatedAt: new Date().toISOString(),
  };
}
