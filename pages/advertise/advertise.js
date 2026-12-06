// pages/advertise/advertise.js — 9-TV In-Shop Advertising Packages & Inquiry Controller
import { NINE_TV_AD_PACKAGES } from '../../utils/seedFabulousCuts.js';
import { universalCart } from '../../utils/eventCart.js';
import { contentDB } from '../../core/db.js';
import { toast } from '../../utils/toast.js';

function escapeHTML(str) {
  return String(str || '').replace(/[&<>'"]/g, (tag) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag] || tag));
}

export async function initAdvertisePage() {
  const grid = document.getElementById('fc-advertise-packages-grid');
  if (grid) {
    grid.innerHTML = NINE_TV_AD_PACKAGES.map((pkg, idx) => `
      <article class="fc-card ${idx === 1 ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem;">
        <div>
          <span class="fc-badge ${idx === 2 ? 'fc-badge-cognac' : ''}" style="margin-bottom: 0.75rem;">${escapeHTML(pkg.tier)}</span>
          <h3 style="font-size: 1.25rem; font-weight: 900; color: #F4F4F6; margin: 0 0 0.5rem 0;">${escapeHTML(pkg.name)}</h3>
          <div style="margin-bottom: 0.85rem;">
            <span style="font-size: 2.15rem; font-weight: 900; color: #E0B454;">$${pkg.price}</span>
            <span style="font-size: 0.85rem; color: #A0A8B4;">${escapeHTML(pkg.billingLabel)}</span>
            <div style="font-size: 0.75rem; color: #C89B3C; font-weight: 700; text-transform: uppercase; margin-top: 2px;">${escapeHTML(pkg.durationLabel)}</div>
          </div>
          <p style="font-size: 0.9rem; color: #A0A8B4; line-height: 1.6; margin: 0 0 1rem 0;">${escapeHTML(pkg.description)}</p>
          <ul style="list-style: none; padding: 0; margin: 0 0 1.25rem 0; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.85rem; color: #D5DAE2;">
            ${pkg.features.map(f => `<li><span style="color: #C89B3C; font-weight: 900;">✓</span> ${escapeHTML(f)}</li>`).join('')}
          </ul>
        </div>
        <button type="button" class="fc-btn fc-btn-brass fc-adv-add-cart" data-id="${escapeHTML(pkg.id)}" style="width: 100%;">
          Reserve Package &mdash; Add to Cart
        </button>
      </article>
    `).join('');

    grid.querySelectorAll('.fc-adv-add-cart').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const pkg = NINE_TV_AD_PACKAGES.find(p => p.id === id);
        if (!pkg) return;
        universalCart.addItem(null, 'sponsorship', pkg.id, 1, pkg.price, `9-TV In-Shop Advertising: ${pkg.name} (Monthly)`);
        toast.success(`"${pkg.name}" ($${pkg.price}/mo) added to your cart! Ready for Stripe subscription checkout.`);
      });
    });
  }

  const form = document.getElementById('fc-ad-inquiry-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bizName = document.getElementById('ad-biz-name')?.value.trim() || '';
      const contactName = document.getElementById('ad-contact-name')?.value.trim() || '';
      const email = document.getElementById('ad-contact-email')?.value.trim() || '';
      const phone = document.getElementById('ad-contact-phone')?.value.trim() || '';
      const pkgName = document.getElementById('ad-package-select')?.value || 'Spotlight Rotation';
      const notes = document.getElementById('ad-notes')?.value.trim() || '';

      if (!bizName || !contactName || !email) {
        toast.error('Please enter your business name, contact name, and email.');
        return;
      }

      try {
        const leads = JSON.parse(localStorage.getItem('fabulous_9tv_ad_leads') || '[]');
        leads.unshift({ bizName, contactName, email, phone, pkgName, notes, createdAt: new Date().toISOString() });
        localStorage.setItem('fabulous_9tv_ad_leads', JSON.stringify(leads.slice(0, 30)));

        await contentDB.registerOrMergeUser({
          name: `${contactName} (${bizName})`,
          email,
          phone,
          role: 'prospect',
          adInterestPackage: pkgName,
          adNotes: notes
        });

        toast.success(`9-TV Ad Placement request received for ${bizName}! Our Scottsdale media desk will follow up within 24 hours.`);
        form.reset();
      } catch (err) {
        console.error('[Advertise Page]: Inquiry error', err);
        toast.error('Unable to submit inquiry. Call (480) 513-1099 directly.');
      }
    });
  }
}
