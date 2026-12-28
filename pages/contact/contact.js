// pages/contact/contact.js — Fabulous Cuts Shift-Aware Booking (8 Verified Schedules + SAVE5)
import { contentDB } from '../../core/db.js';
import { errorHandler } from '../../core/error-handler.js';
import { toast } from '../../utils/toast.js';
import { FABULOUS_SERVICES, FABULOUS_MENU_CATEGORIES, FABULOUS_BARBERS } from '../../site/seedFabulousCuts.js';

const RESERVATIONS_KEY = 'fabulous_cuts_appointments';
let calendarMonthOffset = 0;

function escapeHTML(str) {
  return String(str || '').replace(/[&<>'"]/g, (tag) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[tag] || tag));
}

function getBarberById(id) {
  return FABULOUS_BARBERS.find((b) => b.id === id) || FABULOUS_BARBERS[0];
}

function getShiftRangeForBarberAndDay(barber, dayOfWeek) {
  if (!barber || !barber.weeklyHours) return [9, 17];
  return barber.weeklyHours[dayOfWeek] || null;
}

function getSlotsForBarberAndDay(barber, dayOfWeek) {
  const range = getShiftRangeForBarberAndDay(barber, dayOfWeek);
  if (!range) return [];
  const [startHour, endHour] = range;
  const slots = [];
  for (let h = startHour; h < endHour; h++) {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const displayH = h > 12 ? h - 12 : (h === 0 ? 12 : h);
    slots.push(`${displayH}:00 ${suffix}`);
    if (h + 0.5 < endHour) {
      slots.push(`${displayH}:30 ${suffix}`);
    }
  }
  return slots;
}

function findNextAvailableDateForBarber(barber) {
  const probe = new Date();
  probe.setHours(0, 0, 0, 0);
  probe.setDate(probe.getDate() + 1);
  for (let i = 0; i < 14; i++) {
    if (getShiftRangeForBarberAndDay(barber, probe.getDay())) {
      const iso = `${probe.getFullYear()}-${String(probe.getMonth() + 1).padStart(2, '0')}-${String(probe.getDate()).padStart(2, '0')}`;
      return { iso, dow: probe.getDay() };
    }
    probe.setDate(probe.getDate() + 1);
  }
  const iso = `${probe.getFullYear()}-${String(probe.getMonth() + 1).padStart(2, '0')}-${String(probe.getDate()).padStart(2, '0')}`;
  return { iso, dow: probe.getDay() };
}

function loadSavedReservations() {
  try {
    const raw = localStorage.getItem(RESERVATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveReservation(record) {
  const list = loadSavedReservations();
  list.unshift(record);
  localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list.slice(0, 20)));
  return list;
}

function renderSavedReservations() {
  const wrap = document.getElementById('fc-saved-reservations-wrap');
  const listEl = document.getElementById('fc-saved-reservations-list');
  if (!wrap || !listEl) return;

  const list = loadSavedReservations();
  if (!list.length) {
    wrap.style.display = 'none';
    return;
  }

  wrap.style.display = 'block';
  listEl.innerHTML = list.slice(0, 5).map((r) => `
    <div style="padding: 0.75rem 1rem; background: #0B0B0D; border: 1px solid rgba(200,30,43,0.42); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
      <div>
        <strong style="color: #F8F7F4; display: block; font-size: 0.9rem;">${escapeHTML(r.serviceTitle)} &bull; ${escapeHTML(r.barberName)}</strong>
        <span style="font-size: 0.8rem; color: #A8A8B3;">📅 ${escapeHTML(r.date)} at ${escapeHTML(r.timeSlot)} ${r.notes ? `• "${escapeHTML(r.notes)}"` : ''}</span>
      </div>
      <div style="text-align: right;">
        <strong style="color: #FF6B74; font-size: 0.95rem;">$${r.finalPrice}</strong>
        <span style="display: block; font-size: 0.7rem; color: #D4D4DC; font-weight: 700;">${escapeHTML(r.paymentStatus)}</span>
      </div>
    </div>
  `).join('');
}

export async function initContactPage() {
  const serviceSelect = document.getElementById('appt-service');
  const barberSelect = document.getElementById('appt-barber');
  const shiftTextEl = document.getElementById('fc-barber-shift-text');
  const promoInput = document.getElementById('appt-promo');
  const dateInput = document.getElementById('appt-date');
  const timeslotSelect = document.getElementById('appt-timeslot');
  const calendarWrapper = document.getElementById('calendar-wrapper');
  const prevBtn = document.getElementById('btn-prev-month');
  const nextBtn = document.getElementById('btn-next-month');
  const apptForm = document.getElementById('appointment-form');
  const msgForm = document.getElementById('contact-form');

  // 1. Populate Categorized Full 4-Category Service Menu (<optgroup>)
  if (serviceSelect) {
    serviceSelect.innerHTML = FABULOUS_MENU_CATEGORIES.map((cat) => {
      const catItems = FABULOUS_SERVICES.filter((s) => s.category === cat);
      return `<optgroup label="${escapeHTML(cat)}">${catItems.map(
        (s) => `<option value="${s.id}">${escapeHTML(s.title)} (${escapeHTML(s.duration)}) — ${escapeHTML(s.priceDisplay || `$${s.price}`)}</option>`
      ).join('')}</optgroup>`;
    }).join('');
    const preSvc = sessionStorage.getItem('fc_selected_service');
    if (preSvc && FABULOUS_SERVICES.some((s) => s.id === preSvc)) {
      serviceSelect.value = preSvc;
    }
  }

  // 2. Populate Real 8-Person Crew + First Available
  if (barberSelect) {
    barberSelect.innerHTML = FABULOUS_BARBERS.map(
      (b) => `<option value="${b.id}">${escapeHTML(b.name)} — ${escapeHTML(b.role)}</option>`
    ).join('');
    const preBarber = sessionStorage.getItem('fc_selected_barber');
    if (preBarber && FABULOUS_BARBERS.some((b) => b.id === preBarber)) {
      barberSelect.value = preBarber;
    }
  }

  function updateSummary() {
    const svc = FABULOUS_SERVICES.find((s) => s.id === serviceSelect?.value) || FABULOUS_SERVICES[0];
    const barber = getBarberById(barberSelect?.value);
    const promo = (promoInput?.value || '').trim().toUpperCase();
    const eligibleDiscount = promo === 'SAVE5' && svc.onlinePrice < svc.price ? 5 : 0;
    const finalPrice = Math.max(0, svc.price - eligibleDiscount);

    const svcNameEl = document.getElementById('fc-summary-service-name');
    const barberNameEl = document.getElementById('fc-summary-barber-name');
    const origEl = document.getElementById('fc-summary-orig-price');
    const finalEl = document.getElementById('fc-summary-final-price');

    if (svcNameEl) svcNameEl.textContent = svc.title;
    if (barberNameEl) barberNameEl.textContent = `Pro: ${barber.name} • ${svc.duration}`;
    if (shiftTextEl) shiftTextEl.textContent = `${barber.displayName || barber.name}: ${barber.scheduleSummary}`;
    if (origEl) {
      origEl.textContent = svc.priceDisplay || `$${svc.price}`;
      origEl.style.display = eligibleDiscount > 0 ? 'inline' : 'none';
    }
    if (finalEl) finalEl.textContent = `$${finalPrice}`;
  }

  // 3. Barber-Shift-Aware Multi-Month Calendar
  function renderCalendar() {
    if (!calendarWrapper) return;
    const barber = getBarberById(barberSelect?.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthsHtml = [];

    for (let m = 0; m < 2; m++) {
      const target = new Date(today.getFullYear(), today.getMonth() + calendarMonthOffset + m, 1);
      const year = target.getFullYear();
      const month = target.getMonth();
      const monthName = target.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const firstDay = target.getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();

      let daysGrid = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
        .map((d) => `<div style="text-align: center; font-size: 0.72rem; font-weight: 800; color: #FF6B74; padding: 4px 0;">${d}</div>`)
        .join('');

      for (let pad = 0; pad < firstDay; pad++) {
        daysGrid += `<div></div>`;
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const cellDate = new Date(year, month, day);
        const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isPast = cellDate < today;
        const shiftRange = getShiftRangeForBarberAndDay(barber, cellDate.getDay());
        const isUnavailable = isPast || !shiftRange;
        const isSelected = !isUnavailable && dateInput?.value === iso;
        const isFri = cellDate.getDay() === 5;

        daysGrid += `
          <button
            type="button"
            class="fc-cal-day"
            data-iso="${iso}"
            data-dow="${cellDate.getDay()}"
            ${isUnavailable ? 'disabled' : ''}
            style="
              padding: 7px 2px;
              font-size: 0.8rem;
              font-weight: 700;
              border-radius: 3px;
              border: 1px solid ${isSelected ? '#E63946' : (isUnavailable ? 'transparent' : '#2A2A33')};
              background: ${isSelected ? '#C81E2B' : (isUnavailable ? 'transparent' : '#141418')};
              color: ${isSelected ? '#FFFFFF' : (isUnavailable ? '#454550' : '#F8F7F4')};
              cursor: ${isUnavailable ? 'not-allowed' : 'pointer'};
            "
            title="${isUnavailable ? `${barber.displayName || barber.name} is off on this day` : (isFri ? 'Friday Shift (+ Comedy Lounge Doors 6 PM)' : 'Open Shift Available')}"
          >${day}</button>
        `;
      }

      monthsHtml.push(`
        <div style="background: #0B0B0D; border: 1px solid #24242B; padding: 1rem; border-radius: 4px;">
          <div style="text-align: center; font-weight: 800; color: #F8F7F4; margin-bottom: 0.65rem; font-size: 0.9rem; letter-spacing: 0.04em; text-transform: uppercase;">${monthName}</div>
          <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px;">${daysGrid}</div>
        </div>
      `);
    }

    calendarWrapper.innerHTML = monthsHtml.join('');

    calendarWrapper.querySelectorAll('.fc-cal-day:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => {
        const iso = btn.getAttribute('data-iso');
        const dow = Number(btn.getAttribute('data-dow'));
        if (dateInput) dateInput.value = iso;
        refreshTimeslotsForDate(iso, dow);
        renderCalendar();
      });
    });
  }

  async function refreshTimeslotsForDate(iso, dow) {
    if (!timeslotSelect) return;
    const barber = getBarberById(barberSelect?.value);
    const svc = FABULOUS_SERVICES.find((s) => s.id === serviceSelect?.value) || FABULOUS_SERVICES[0];
    const durationMin = parseInt(svc.duration, 10) || 30;
    try {
      const res = await fetch(`/api/calendar-booking?date=${encodeURIComponent(iso)}&durationMin=${durationMin}&providerId=${encodeURIComponent(barber.id)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.slots) && data.slots.length > 0) {
          timeslotSelect.innerHTML = data.slots.map((s) => {
            const who = (s.availableProviders || []).map((p) => p.name).join(', ');
            return `<option value="${escapeHTML(s.label)}" data-time="${escapeHTML(s.time)}">${escapeHTML(s.label)}${barber.id === 'any' && who ? ` (${escapeHTML(who)})` : ''}</option>`;
          }).join('');
          return;
        }
      }
    } catch (_) {}
    const shiftSlots = getSlotsForBarberAndDay(barber, dow);
    if (!shiftSlots.length) {
      timeslotSelect.innerHTML = `<option value="">No shift scheduled on this day — choose another date</option>`;
      return;
    }
    timeslotSelect.innerHTML = shiftSlots.map((s) => `<option value="${s}">${s}</option>`).join('');
  }

  function syncForSelectedBarber() {
    const barber = getBarberById(barberSelect?.value);
    updateSummary();
    const curIso = dateInput?.value;
    const curDt = curIso ? new Date(`${curIso}T12:00:00`) : null;
    if (!curDt || !getShiftRangeForBarberAndDay(barber, curDt.getDay())) {
      const next = findNextAvailableDateForBarber(barber);
      if (dateInput) dateInput.value = next.iso;
      refreshTimeslotsForDate(next.iso, next.dow);
    } else {
      refreshTimeslotsForDate(curIso, curDt.getDay());
    }
    renderCalendar();
  }

  serviceSelect?.addEventListener('change', () => {
    updateSummary();
    const iso = dateInput?.value;
    if (iso) refreshTimeslotsForDate(iso, new Date(`${iso}T12:00:00`).getDay());
  });
  barberSelect?.addEventListener('change', syncForSelectedBarber);
  promoInput?.addEventListener('input', updateSummary);

  syncForSelectedBarber();
  renderSavedReservations();

  prevBtn?.addEventListener('click', () => {
    if (calendarMonthOffset > 0) {
      calendarMonthOffset--;
      renderCalendar();
    }
  });

  nextBtn?.addEventListener('click', () => {
    if (calendarMonthOffset < 3) {
      calendarMonthOffset++;
      renderCalendar();
    }
  });

  // 4. Submit Chair Reservation (Native Google Calendar Sync + Local Store)
  apptForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('appt-name')?.value.trim() || '';
    const email = document.getElementById('appt-email')?.value.trim() || '';
    const phone = document.getElementById('appt-phone')?.value.trim() || '';
    const date = dateInput?.value || '';
    const timeSlot = timeslotSelect?.value || '';
    const promo = (promoInput?.value || '').trim().toUpperCase();
    const notes = document.getElementById('appt-notes')?.value.trim() || '';

    if (!name || !email || !date || !timeSlot) {
      toast.error('Please fill in your name, email, date, and an open shift time slot.');
      return;
    }

    const svc = FABULOUS_SERVICES.find((s) => s.id === serviceSelect?.value) || FABULOUS_SERVICES[0];
    const barber = getBarberById(barberSelect?.value);
    const discount = promo === 'SAVE5' && svc.onlinePrice < svc.price ? 5 : 0;
    const finalPrice = Math.max(0, svc.price - discount);
    const durationMin = parseInt(svc.duration, 10) || 30;

    let gcalSynced = false;
    let assignedBarberName = barber.name;
    try {
      const calRes = await fetch('/api/calendar-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: barber.id,
          date,
          time: timeslotSelect?.selectedOptions?.[0]?.dataset?.time || timeSlot,
          durationMin,
          serviceName: svc.title,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          promoCode: promo,
          notes,
          source: 'web'
        })
      });
      if (calRes.ok) {
        const calData = await calRes.json();
        if (calData?.ok) {
          gcalSynced = calData.syncedToGoogleWorkspace === true;
          if (calData.provider?.name) assignedBarberName = calData.provider.name;
        }
      }
    } catch (_) {}

    const record = {
      id: `appt_${Date.now()}`,
      name,
      email,
      phone,
      serviceId: svc.id,
      serviceTitle: svc.title,
      barberId: barber.id,
      barberName: assignedBarberName,
      date,
      timeSlot,
      promoCode: promo,
      regularPrice: svc.price,
      finalPrice,
      notes,
      paymentStatus: gcalSynced
        ? (discount > 0 ? 'Google Calendar Synced (SAVE5 Applied)' : 'Google Calendar Synced')
        : (discount > 0 ? 'Confirmed (SAVE5 Applied)' : 'Confirmed (Pay In-Shop)'),
      createdAt: new Date().toISOString()
    };

    try {
      saveReservation(record);
      await contentDB.registerOrMergeUser({
        name,
        email,
        phone,
        role: 'prospect',
        lastAppointment: record
      });
      renderSavedReservations();
      toast.success(`Chair confirmed with ${assignedBarberName} on ${date} at ${timeSlot} ($${finalPrice}${discount ? ' with SAVE5' : ''})${gcalSynced ? ' — synced to Google Calendar!' : '!'}`);
      apptForm.reset();
      if (promoInput) promoInput.value = 'SAVE5';
      syncForSelectedBarber();
    } catch (err) {
      errorHandler.handleError(err, 'Fabulous Cuts Booking');
      toast.error('Could not save reservation. Please call (480) 513-1099.');
    }
  });

  // 5. Direct Inquiry Form
  msgForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('contact-name')?.value.trim() || '';
    const email = document.getElementById('contact-email')?.value.trim() || '';
    const body = document.getElementById('contact-body')?.value.trim() || '';

    if (!name || !email || !body) {
      toast.error('Please complete all inquiry fields.');
      return;
    }

    try {
      await contentDB.registerOrMergeUser({
        name,
        email,
        role: 'prospect',
        lastInquiry: { body, date: new Date().toISOString() }
      });
      toast.success(`Message received, ${name}! Our North Scottsdale desk will reply shortly.`);
      msgForm.reset();
    } catch (err) {
      errorHandler.handleError(err, 'Fabulous Cuts Direct Inquiry');
      toast.error('Unable to send message right now. Call (480) 513-1099.');
    }
  });
}
