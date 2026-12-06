// pages/home/home.js — Fabulous Cuts Scottsdale Homepage Controller
import { contentDB } from '../../core/db.js';
import { errorHandler } from '../../core/error-handler.js';
import { toast } from '../../utils/toast.js';
import { initScrollReveal } from '../../utils/observer.js';
import { universalCart } from '../../utils/eventCart.js';
import { FABULOUS_SERVICES, NINE_TV_AD_PACKAGES } from '../../utils/seedFabulousCuts.js';

function escapeHTML(str) {
  return String(str || '').replace(/[&<>'"]/g, (tag) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag] || tag));
}

export async function initHomePage() {
  console.log('[Home Page]: Initializing Fabulous Cuts Scottsdale showcase...');

  // 1. Render Core Grooming Services Catalog (Phase 2)
  const servicesGrid = document.getElementById('fc-services-grid');
  if (servicesGrid) {
    servicesGrid.innerHTML = FABULOUS_SERVICES.map((svc) => `
      <article class="fc-card ${svc.id === 'svc-executive-package' ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem;">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; gap: 0.5rem;">
            <span class="fc-badge">${escapeHTML(svc.badge)}</span>
            <span style="font-size: 0.78rem; color: #A0A8B4; font-weight: 700; text-transform: uppercase;">⏱ ${escapeHTML(svc.duration)}</span>
          </div>
          <h3 style="font-size: 1.2rem; font-weight: 900; color: #F4F4F6; margin: 0 0 0.5rem 0;">${escapeHTML(svc.title)}</h3>
          <p style="font-size: 0.9rem; color: #A0A8B4; line-height: 1.6; margin: 0 0 1rem 0;">${escapeHTML(svc.description)}</p>
          <ul style="list-style: none; padding: 0; margin: 0 0 1.25rem 0; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.82rem; color: #D5DAE2;">
            ${svc.highlights.map(h => `<li><span style="color: #C89B3C; font-weight: 900;">▸</span> ${escapeHTML(h)}</li>`).join('')}
          </ul>
        </div>
        <div style="border-top: 1px solid #1F242A; padding-top: 1rem; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
          <div>
            <span style="font-size: 1.35rem; font-weight: 900; color: #E0B454;">$${svc.onlinePrice}</span>
            <span style="font-size: 0.8rem; color: #A0A8B4; text-decoration: line-through; margin-left: 0.35rem;">$${svc.price}</span>
            <div style="font-size: 0.7rem; color: #C89B3C; font-weight: 700; text-transform: uppercase;">With Code SAVE5</div>
          </div>
          <button type="button" class="fc-btn fc-btn-brass fc-book-service-btn" data-service-id="${escapeHTML(svc.id)}" style="padding: 0.65rem 1rem; font-size: 0.75rem;">
            Book Now — Save $5
          </button>
        </div>
      </article>
    `).join('');

    servicesGrid.querySelectorAll('.fc-book-service-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-service-id');
        sessionStorage.setItem('fc_selected_service', id);
        sessionStorage.setItem('fc_promo_code', 'SAVE5');
        window.router?.navigateTo('/contact#booking-widget');
      });
    });
  }

  // 2. Bind Friday Comedy Night Quick-Reserve Buttons (Phase 3)
  document.querySelectorAll('.fc-quick-ticket-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tier = btn.getAttribute('data-tier');
      if (tier === 'vip') {
        universalCart.addItem('fabulous-comedy-friday-1', 'ticket', 'fabulous-comedy-friday-1-vip-table', 1, 120, 'The Fabulous Comedy Experience — VIP Lounge Table (4 Guests)');
        toast.success('VIP Lounge Table ($120) added to cart! Ready for checkout.');
      } else {
        universalCart.addItem('fabulous-comedy-friday-1', 'ticket', 'fabulous-comedy-friday-1-ga', 1, 20, 'The Fabulous Comedy Experience — Friday General Admission Seat');
        toast.success('Friday Comedy GA Seat ($20) added to cart!');
      }
    });
  });

  // 3. Render Homepage Video Series & Comedy Clips Preview (Phase 4)
  const videosGrid = document.getElementById('fc-home-videos-grid');
  if (videosGrid) {
    try {
      const videos = await contentDB.getContentByType('video', 6);
      const featured = (videos || []).slice(0, 3);
      videosGrid.innerHTML = featured.map((v) => `
        <article class="fc-card" style="padding: 0; overflow: hidden; display: flex; flex-direction: column;">
          <div style="position: relative; aspect-ratio: 16/9; background: #000;">
            <img src="${escapeHTML(v.poster || v.thumbnail)}" alt="${escapeHTML(v.title)}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
            <span style="position: absolute; top: 0.75rem; left: 0.75rem;" class="fc-badge">${escapeHTML(v.category || 'Media')}</span>
            <span style="position: absolute; bottom: 0.75rem; right: 0.75rem; background: rgba(14,16,18,0.88); color: #F4F4F6; padding: 2px 8px; font-size: 0.75rem; font-weight: 700;">${escapeHTML(v.duration || '08:00')}</span>
          </div>
          <div style="padding: 1.25rem; display: flex; flex-direction: column; flex: 1; gap: 0.65rem;">
            <h3 style="font-size: 1.05rem; font-weight: 800; color: #F4F4F6; margin: 0; line-height: 1.35;">${escapeHTML(v.title)}</h3>
            <p style="font-size: 0.85rem; color: #A0A8B4; margin: 0; line-height: 1.5; flex: 1;">${escapeHTML(v.description)}</p>
            <a href="/videos" class="fc-btn fc-btn-outline" style="width: 100%; padding: 0.6rem;" data-link>▶ Watch in Video Hub</a>
          </div>
        </article>
      `).join('');
    } catch (err) {
      console.warn('[Home Page]: Video preview load deferred.', err);
    }
  }

  // 4. Render 9-TV In-Shop Advertising Packages (Phase 5)
  const adsGrid = document.getElementById('fc-home-ads-grid');
  if (adsGrid) {
    adsGrid.innerHTML = NINE_TV_AD_PACKAGES.map((pkg, idx) => `
      <article class="fc-card ${idx === 1 ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem;">
        <div>
          <span class="fc-badge ${idx === 2 ? 'fc-badge-cognac' : ''}" style="margin-bottom: 0.75rem;">${escapeHTML(pkg.tier)}</span>
          <h3 style="font-size: 1.2rem; font-weight: 900; color: #F4F4F6; margin: 0 0 0.35rem 0;">${escapeHTML(pkg.name)}</h3>
          <div style="margin: 0.75rem 0 1rem 0;">
            <span style="font-size: 2rem; font-weight: 900; color: #E0B454;">$${pkg.price}</span>
            <span style="font-size: 0.85rem; color: #A0A8B4;">${escapeHTML(pkg.billingLabel)}</span>
            <div style="font-size: 0.75rem; color: #C89B3C; font-weight: 700; text-transform: uppercase; margin-top: 2px;">${escapeHTML(pkg.durationLabel)}</div>
          </div>
          <p style="font-size: 0.88rem; color: #A0A8B4; line-height: 1.55; margin: 0 0 1rem 0;">${escapeHTML(pkg.description)}</p>
          <ul style="list-style: none; padding: 0; margin: 0 0 1.25rem 0; display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.82rem; color: #D5DAE2;">
            ${pkg.features.map(f => `<li><span style="color: #C89B3C;">✓</span> ${escapeHTML(f)}</li>`).join('')}
          </ul>
        </div>
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
          <button type="button" class="fc-btn fc-btn-brass fc-reserve-ad-btn" data-ad-id="${escapeHTML(pkg.id)}" style="width: 100%; padding: 0.7rem;">
            Reserve Package (Add to Cart)
          </button>
          <a href="/advertise" class="fc-btn fc-btn-outline" style="width: 100%; padding: 0.6rem; font-size: 0.75rem;" data-link>
            Request Custom 9-TV Placement
          </a>
        </div>
      </article>
    `).join('');

    adsGrid.querySelectorAll('.fc-reserve-ad-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const adId = btn.getAttribute('data-ad-id');
        const pkg = NINE_TV_AD_PACKAGES.find(p => p.id === adId);
        if (!pkg) return;
        universalCart.addItem(null, 'sponsorship', pkg.id, 1, pkg.price, `9-TV Ad Package: ${pkg.name} (Monthly)`);
        toast.success(`Added "${pkg.name}" ($${pkg.price}/mo) to cart! Ready for Stripe billing setup.`);
      });
    });
  }

  // 5. Lead Magnet VIP List Form
  const leadMagnetForm = document.getElementById('lead-magnet-form');
  const leadEmailInput = document.getElementById('lead-magnet-email');
  const leadSubmitBtn = document.getElementById('btn-lead-magnet-submit');

  if (leadMagnetForm && leadEmailInput && leadSubmitBtn) {
    leadMagnetForm.onsubmit = async (e) => {
      e.preventDefault();
      const email = leadEmailInput.value.trim();
      if (!email) return;

      leadSubmitBtn.disabled = true;
      leadSubmitBtn.textContent = 'Joining...';
      try {
        await contentDB.registerOrMergeUser({
          email,
          role: 'subscriber',
          name: email.split('@')[0],
          promoCode: 'SAVE5',
          leadMagnetAcquired: true,
          consentDate: new Date().toISOString()
        });
        toast.success('Welcome to the Fabulous Cuts VIP Club! Use code SAVE5 on your next online booking.');
        leadMagnetForm.reset();
      } catch (err) {
        errorHandler.handleError(err, 'Fabulous Cuts VIP Signup');
        toast.error('Failed to submit, please try again.');
      } finally {
        leadSubmitBtn.disabled = false;
        leadSubmitBtn.textContent = 'Join VIP List';
      }
    };
  }

  // 6. Trigger Scroll Reveal
  try {
    initScrollReveal();
  } catch (_) {}
}
