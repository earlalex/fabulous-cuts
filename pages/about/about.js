// pages/about/about.js — Fabulous Cuts Verified 8-Person Crew & Schedules Controller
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

export async function initAboutPage() {
  const barbersGrid = document.getElementById('fc-barbers-grid');
  if (barbersGrid) {
    const crew = FABULOUS_BARBERS.filter((b) => b.id !== 'any');
    barbersGrid.innerHTML = crew.map((b, idx) => `
      <article class="fc-card ${idx === 0 ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem; padding: 0; overflow: hidden;">
        <div>
          <div style="position: relative; aspect-ratio: 4/3; background: #0B0B0D; overflow: hidden; border-bottom: 1px solid #24242B;">
            <img src="${escapeHTML(b.photo || './assets/media/shop-floor-scottsdale.jpg')}" alt="${escapeHTML(b.name)} — Fabulous Cuts Scottsdale" loading="lazy" style="width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block;" />
            <span class="fc-badge" style="position: absolute; top: 0.75rem; left: 0.75rem; background: rgba(11,11,13,0.86);">${escapeHTML(b.role)}</span>
          </div>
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
            Book with ${escapeHTML(b.displayName || b.name)} (Save $5)
          </button>
        </div>
      </article>
    `).join('');

    barbersGrid.querySelectorAll('.fc-book-barber-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sessionStorage.setItem('fc_selected_barber', btn.getAttribute('data-barber'));
        sessionStorage.setItem('fc_promo_code', 'SAVE5');
        window.router?.navigateTo('/contact#booking-widget');
      });
    });
  }
}
