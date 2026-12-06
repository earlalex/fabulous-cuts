// components/global/AppointmentPicker.js
import { FABULOUS_SERVICES, FABULOUS_BARBERS } from '../../utils/seedFabulousCuts.js';

export class AppointmentPicker extends HTMLElement {
  connectedCallback() {
    const title = this.getAttribute('title') || 'Book Your Chair Online & Save $5';
    const subtitle = this.getAttribute('subtitle') || 'Select your grooming service and preferred master barber (including Maria & crew). Apply code SAVE5 automatically at reservation — ready for instant checkout or in-shop payment.';
    const btnText = this.getAttribute('btn-text') || 'Lock In Time & Save $5';

    const escapeHTML = (str) => String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    this.innerHTML = `
      <section class="fc-card fc-card-featured appointment-picker-widget" aria-label="${escapeHTML(title)}" style="margin: 1.5rem 0;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem;">
          <div>
            <span class="fc-kicker">Online Reservation • Code SAVE5</span>
            <h2 style="font-size: clamp(1.4rem, 3vw, 1.95rem); color: #F4F4F6; font-weight: 900; margin: 0 0 0.5rem 0;">${escapeHTML(title)}</h2>
            <p style="color: #A0A8B4; font-size: 0.95rem; margin: 0; max-width: 680px;">${escapeHTML(subtitle)}</p>
          </div>
          <span class="fc-badge">SAVE5 • $5 OFF ONLINE</span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; align-items: end;">
          <div>
            <label for="ap-quick-service" style="display: block; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #C89B3C; margin-bottom: 0.4rem;">Grooming Service</label>
            <select id="ap-quick-service" style="width: 100%; padding: 0.75rem; font-weight: 600;">
              ${FABULOUS_SERVICES.map(s => `<option value="${s.id}">${escapeHTML(s.title)} — $${s.onlinePrice} w/ SAVE5 (Reg. $${s.price})</option>`).join('')}
            </select>
          </div>

          <div>
            <label for="ap-quick-barber" style="display: block; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #C89B3C; margin-bottom: 0.4rem;">Preferred Barber</label>
            <select id="ap-quick-barber" style="width: 100%; padding: 0.75rem; font-weight: 600;">
              ${FABULOUS_BARBERS.map(b => `<option value="${b.id}">${escapeHTML(b.name)} — ${escapeHTML(b.role)}</option>`).join('')}
            </select>
          </div>

          <div>
            <button type="button" id="ap-quick-go" class="fc-btn fc-btn-brass" style="width: 100%;">
              ${escapeHTML(btnText)} &rarr;
            </button>
          </div>
        </div>
      </section>
    `;

    const goBtn = this.querySelector('#ap-quick-go');
    goBtn?.addEventListener('click', () => {
      const svc = this.querySelector('#ap-quick-service')?.value || FABULOUS_SERVICES[0].id;
      const barber = this.querySelector('#ap-quick-barber')?.value || 'maria';
      sessionStorage.setItem('fc_selected_service', svc);
      sessionStorage.setItem('fc_selected_barber', barber);
      sessionStorage.setItem('fc_promo_code', 'SAVE5');
      if (window.router) {
        window.router.navigateTo('/contact#booking-widget');
      } else {
        window.location.href = '/contact#booking-widget';
      }
    });
  }
}

if (!customElements.get('appointment-picker')) {
  customElements.define('appointment-picker', AppointmentPicker);
}
