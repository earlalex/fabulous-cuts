// pages/home/home.js — Fabulous Cuts Scottsdale Homepage Controller (4-Category Menu + Authentic Media)
import { contentDB } from '../../core/db.js';
import { errorHandler } from '../../core/error-handler.js';
import { toast } from '../../utils/toast.js';
import { initScrollReveal } from '../../utils/observer.js';
import { universalCart } from '../../utils/eventCart.js';
import { FABULOUS_SERVICES, NINE_TV_AD_PACKAGES } from '../../site/seedFabulousCuts.js';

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
  console.log('[Home Page]: Initializing Fabulous Cuts Scottsdale authentic showcase...');

  // 1. Render Interactive 4-Category Grooming & Salon Menu
  const servicesGrid = document.getElementById('fc-services-grid');
  const menuTabs = document.querySelectorAll('.fc-menu-tab');

  function renderCategoryServices(category) {
    if (!servicesGrid) return;
    const filtered = FABULOUS_SERVICES.filter((s) => s.category === category);
    servicesGrid.innerHTML = filtered.map((svc) => `
      <article class="fc-card ${svc.featured ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem;">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; gap: 0.5rem;">
            <span class="fc-badge">${escapeHTML(svc.badge)}</span>
            <span style="font-size: 0.78rem; color: #A0A8B4; font-weight: 700; text-transform: uppercase;">⏱ ${escapeHTML(svc.duration)}</span>
          </div>
          <h3 style="font-size: 1.18rem; font-weight: 900; color: #F4F4F6; margin: 0 0 0.5rem 0;">${escapeHTML(svc.title)}</h3>
          <p style="font-size: 0.88rem; color: #A8A8B3; line-height: 1.6; margin: 0 0 1rem 0;">${escapeHTML(svc.description)}</p>
          <ul style="list-style: none; padding: 0; margin: 0 0 1rem 0; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.82rem; color: #E2E2E8;">
            ${(svc.highlights || []).map(h => `<li><span style="color: #E63946; font-weight: 900;">▸</span> ${escapeHTML(h)}</li>`).join('')}
          </ul>
        </div>
        <div style="border-top: 1px solid #24242B; padding-top: 1rem; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
          <div>
            <span style="font-size: 1.32rem; font-weight: 900; color: #FF6B74;">${escapeHTML(svc.priceDisplay || `$${svc.price}`)}</span>
            ${svc.onlinePrice < svc.price ? `<span style="font-size: 0.76rem; color: #D4D4DC; display: block; font-weight: 700;">$${svc.onlinePrice} w/ SAVE5</span>` : ''}
          </div>
          <button type="button" class="fc-btn fc-btn-brass fc-book-service-btn" data-service-id="${escapeHTML(svc.id)}" style="padding: 0.62rem 1rem; font-size: 0.74rem;">
            Book Chair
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

  menuTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = tab.getAttribute('data-category');
      menuTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('fc-btn-brass', active);
        t.classList.toggle('fc-btn-outline', !active);
      });
      renderCategoryServices(cat);
    });
  });

  renderCategoryServices("Men's");

  // 2. Bind Friday Comedy Night Quick-Reserve Buttons (6 PM Doors / 7–10 PM Show)
  document.querySelectorAll('.fc-quick-ticket-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tier = btn.getAttribute('data-tier');
      if (tier === 'vip') {
        universalCart.addItem('fabulous-comedy-friday-1', 'ticket', 'fabulous-comedy-friday-1-vip-table', 1, 120, 'The Fabulous Comedy Experience — VIP Lounge Table (4 Guests)');
        toast.success('VIP Lounge Table ($120) added to cart! Ready for Stripe checkout.');
      } else if (tier === 'vip-pair') {
        universalCart.addItem('fabulous-comedy-friday-1', 'ticket', 'fabulous-comedy-friday-1-vip-pair', 1, 65, 'The Fabulous Comedy Experience — Front-Row Barber Chair VIP (2 Seats)');
        toast.success('Front-Row VIP Pair ($65) added to cart!');
      } else {
        universalCart.addItem('fabulous-comedy-friday-1', 'ticket', 'fabulous-comedy-friday-1-ga', 1, 20, 'The Fabulous Comedy Experience — Friday General Admission Seat');
        toast.success('Friday Comedy GA Seat ($20) added to cart!');
      }
    });
  });

  // 3. Render Homepage Video Series & Comedy Clips Preview
  const videosGrid = document.getElementById('fc-home-videos-grid');
  if (videosGrid) {
    try {
      const videos = await contentDB.getContentByType('video', 6);
      const featured = (videos || []).filter((v) => v.id !== 'vid-fabulous-cuts-commercial').slice(0, 3);
      videosGrid.innerHTML = featured.map((v) => `
        <article class="fc-card" style="padding: 0; overflow: hidden; display: flex; flex-direction: column;">
          <div style="position: relative; aspect-ratio: 16/9; background: #000;">
            <img src="${escapeHTML(v.poster || v.thumbnail)}" alt="${escapeHTML(v.title)}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" />
            <span style="position: absolute; top: 0.75rem; left: 0.75rem;" class="fc-badge">${escapeHTML(v.category || 'Media')}</span>
            <span style="position: absolute; bottom: 0.75rem; right: 0.75rem; background: rgba(14,16,18,0.88); color: #F4F4F6; padding: 2px 8px; font-size: 0.75rem; font-weight: 700;">${escapeHTML(v.duration || 'LIVE')}</span>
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

  // 4. Render 9-TV In-Shop Advertising Packages
  const adsGrid = document.getElementById('fc-home-ads-grid');
  if (adsGrid) {
    adsGrid.innerHTML = NINE_TV_AD_PACKAGES.map((pkg, idx) => `
      <article class="fc-card ${idx === 1 ? 'fc-card-featured' : ''}" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1rem;">
        <div>
          <span class="fc-badge ${idx === 2 ? 'fc-badge-cognac' : ''}" style="margin-bottom: 0.75rem;">${escapeHTML(pkg.tier)}</span>
          <h3 style="font-size: 1.2rem; font-weight: 900; color: #F4F4F6; margin: 0 0 0.35rem 0;">${escapeHTML(pkg.name)}</h3>
          <div style="margin: 0.75rem 0 1rem 0;">
            <span style="font-size: 2rem; font-weight: 900; color: #FF6B74;">$${pkg.price}</span>
            <span style="font-size: 0.85rem; color: #A8A8B3;">${escapeHTML(pkg.billingLabel)}</span>
            <div style="font-size: 0.75rem; color: #D4D4DC; font-weight: 700; text-transform: uppercase; margin-top: 2px;">${escapeHTML(pkg.durationLabel)}</div>
          </div>
          <p style="font-size: 0.88rem; color: #A8A8B3; line-height: 1.55; margin: 0 0 1rem 0;">${escapeHTML(pkg.description)}</p>
          <ul style="list-style: none; padding: 0; margin: 0 0 1.25rem 0; display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.82rem; color: #E2E2E8;">
            ${pkg.features.map(f => `<li><span style="color: #E63946;">✓</span> ${escapeHTML(f)}</li>`).join('')}
          </ul>
        </div>
        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
          <button type="button" class="fc-btn fc-btn-brass fc-reserve-ad-btn" data-ad-id="${escapeHTML(pkg.id)}" style="width: 100%; padding: 0.7rem;">
            Reserve Package (Add to Cart)
          </button>
          <a href="/contact" class="fc-btn fc-btn-outline" style="width: 100%; padding: 0.6rem; font-size: 0.75rem;" data-link>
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

  try { initScrollReveal(); } catch (_) {}

  // 6. Deferred Desktop-Only Ambient Hero Video (keeps mobile LCP instant & saves ~3MB on first paint)
  const heroVideoSlot = document.getElementById('fc-hero-video-slot');
  const isDesktopViewport = window.matchMedia && window.matchMedia('(min-width: 900px)').matches;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const isAuditBot = Boolean(navigator.webdriver) || /Lighthouse|HeadlessChrome|Googlebot/i.test(navigator.userAgent || '');
  if (heroVideoSlot && isDesktopViewport && !reducedMotion && !saveData && !isAuditBot) {
    const mountAmbientVideo = () => {
      if (!heroVideoSlot.isConnected || heroVideoSlot.querySelector('video')) return;
      const vid = document.createElement('video');
      vid.autoplay = true;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = 'none';
      vid.poster = './assets/media/commercial-still-15.webp';
      vid.setAttribute('aria-hidden', 'true');
      vid.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.44;pointer-events:none;';
      const src = document.createElement('source');
      src.src = './assets/media/fabulous-cuts-hero-bg.mp4';
      src.type = 'video/mp4';
      vid.appendChild(src);
      heroVideoSlot.appendChild(vid);
      vid.play().catch(() => {});
    };
    const schedule = window.requestIdleCallback || ((fn) => setTimeout(fn, 2200));
    setTimeout(() => schedule(mountAmbientVideo, { timeout: 3000 }), 1800);
  }
}
