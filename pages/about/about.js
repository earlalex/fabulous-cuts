// pages/about/about.js — Fabulous Cuts Dynamic Interchangeable Crew Roster
// Reads active providers dynamically from configManager.current.calendarBooking.providers
// Shows verified portrait ONLY when present (Boris); renders clean branded crest card for others until headshots are added.
import { configManager } from '../../core/config.js';
import { FABULOUS_BARBERS } from '../../site/seedFabulousCuts.js';

function escapeHTML(str) {
  return String(str || '').replace(/[&<>'"]/g, (tag) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag] || tag));
}

function summarizeWeeklyHours(weeklyHours) {
  if (!weeklyHours || typeof weeklyHours !== 'object') return 'See live booking calendar';
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fmt = (h) => {
    const n = Number(h);
    const mer = n >= 12 ? 'PM' : 'AM';
    const h12 = n % 12 === 0 ? 12 : n % 12;
    return `${h12}${mer}`;
  };
  const parts = [];
  for (let d = 1; d <= 7; d++) {
    const idx = d % 7;
    const rng = weeklyHours[idx] ?? weeklyHours[String(idx)];
    if (Array.isArray(rng) && rng.length >= 2) {
      parts.push(`${dayNames[idx]} ${fmt(rng[0])}–${fmt(rng[1])}`);
    }
  }
  return parts.length ? parts.join(' • ') : 'See live booking calendar';
}

function resolveDynamicCrew() {
  const metaById = new Map(FABULOUS_BARBERS.map((b) => [b.id, b]));
  const cfgProviders = configManager.current?.calendarBooking?.providers;
  if (Array.isArray(cfgProviders) && cfgProviders.length > 0) {
    return cfgProviders
      .filter((p) => p && p.active !== false && p.id !== 'any')
      .map((p) => {
        const meta = metaById.get(p.id) || {};
        return {
          id: p.id,
          name: p.name || meta.name || 'Licensed Specialist',
          displayName: p.displayName || meta.displayName || String(p.name || 'Specialist').split(' ')[0],
          role: p.role || meta.role || 'Licensed Barber / Stylist',
          specialty: p.specialty || meta.specialty || 'Precision Cuts, Fades & Grooming',
          // ONLY show verified portrait photos (never unverified client photos)
          photo: p.photo || p.avatar || meta.photo || '',
          scheduleSummary: p.scheduleSummary || meta.scheduleSummary || summarizeWeeklyHours(p.weeklyHours),
          bio: p.bio || meta.bio || 'Licensed North Scottsdale grooming specialist at Fabulous Cuts in Grayhawk Plaza.'
        };
      });
  }
  return FABULOUS_BARBERS.filter((b) => b.id !== 'any');
}

export async function initAboutPage() {
  const barbersGrid = document.getElementById('fc-barbers-grid');
  if (!barbersGrid) return;

  const crew = resolveDynamicCrew();
  barbersGrid.innerHTML = crew.map((b, idx) => {
    const hasVerifiedPhoto = Boolean(b.photo && String(b.photo).trim());
    const mediaHtml = hasVerifiedPhoto
      ? `
        <div style="position: relative; aspect-ratio: 4/3; background: #0B0B0D; overflow: hidden; border-bottom: 1px solid #24242B;">
          <img src="${escapeHTML(b.photo)}" alt="${escapeHTML(b.name)} — Fabulous Cuts Scottsdale" loading="lazy" style="width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block;" />
          <span class="fc-badge" style="position: absolute; top: 0.75rem; left: 0.75rem; background: rgba(11,11,13,0.88);">${escapeHTML(b.role)}</span>
        </div>`
      : `
        <div style="position: relative; padding: 1.5rem 1.35rem 1.15rem; background: radial-gradient(circle at 50% 0%, rgba(200,30,43,0.16) 0%, #0E0E12 72%); border-bottom: 1px solid #24242B; display: flex; align-items: center; justify-content: space-between; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 0.85rem;">
            <img src="./assets/media/fabulous-cuts-logo.png" alt="Fabulous Cuts Crest" style="width: 54px; height: 54px; object-fit: contain; flex-shrink: 0; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.6));" />
            <div>
              <div style="font-size: 0.66rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #FF6B74;">Fabulous Cuts Scottsdale</div>
              <span class="fc-badge" style="margin-top: 0.35rem;">${escapeHTML(b.role)}</span>
            </div>
          </div>
        </div>`;

    return `
      <article class="fc-card ${idx === 0 ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem; padding: 0; overflow: hidden;">
        <div>
          ${mediaHtml}
          <div style="padding: 1.35rem 1.35rem 0;">
            <h3 style="font-size: 1.25rem; font-weight: 900; color: #F4F4F6; margin: 0 0 0.35rem 0;">${escapeHTML(b.name)}</h3>
            <div style="font-size: 0.8rem; color: #FF6B74; font-weight: 700; margin-bottom: 0.65rem;">${escapeHTML(b.specialty)}</div>
            <div style="font-size: 0.78rem; color: #E2E2E8; background: #0B0B0D; border: 1px solid #24242B; padding: 0.5rem 0.7rem; border-radius: 3px; margin-bottom: 0.85rem;">
              <strong style="color: #FF858D;">Hours:</strong> ${escapeHTML(b.scheduleSummary)}
            </div>
            <p style="font-size: 0.88rem; color: #A0A8B4; margin: 0; line-height: 1.55;">${escapeHTML(b.bio)}</p>
          </div>
        </div>
        <div style="padding: 0 1.35rem 1.35rem;">
          <button type="button" class="fc-btn fc-btn-outline fc-book-barber-btn" data-barber="${escapeHTML(b.id)}" style="width: 100%; padding: 0.65rem;">
            Book Chair (Save $5)
          </button>
        </div>
      </article>
    `;
  }).join('');

  barbersGrid.querySelectorAll('.fc-book-barber-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sessionStorage.setItem('fc_selected_barber', btn.getAttribute('data-barber'));
      sessionStorage.setItem('fc_promo_code', 'SAVE5');
      window.router?.navigateTo('/contact#booking-widget');
    });
  });
}
