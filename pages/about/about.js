// pages/about/about.js — Fabulous Cuts About & Master Barber Crew Controller
import { FABULOUS_BARBERS } from '../../utils/seedFabulousCuts.js';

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
      <article class="fc-card ${idx === 0 ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem;">
        <div>
          <span class="fc-badge" style="margin-bottom: 0.65rem;">${escapeHTML(b.role)}</span>
          <h3 style="font-size: 1.35rem; font-weight: 900; color: #F4F4F6; margin: 0 0 0.4rem 0;">${escapeHTML(b.name)}</h3>
          <div style="font-size: 0.8rem; color: #E0B454; font-weight: 700; margin-bottom: 0.75rem;">${escapeHTML(b.specialty)}</div>
          <p style="font-size: 0.9rem; color: #A0A8B4; margin: 0; line-height: 1.6;">${escapeHTML(b.bio)}</p>
        </div>
        <button type="button" class="fc-btn fc-btn-outline fc-book-barber-btn" data-barber="${escapeHTML(b.id)}" style="width: 100%; padding: 0.65rem;">
          Book with ${escapeHTML(b.name)} (Save $5)
        </button>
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
