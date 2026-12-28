// pages/contact/contact.js — Fabulous Cuts Multi-Service Stacking + Shift-Aware Duration Shifting + Fair Round-Robin Booking
import { contentDB } from '../../core/db.js';
import { configManager } from '../../core/config.js';
import { errorHandler } from '../../core/error-handler.js';
import { toast } from '../../utils/toast.js';
import { FABULOUS_SERVICES, FABULOUS_MENU_CATEGORIES, FABULOUS_BARBERS } from '../../site/seedFabulousCuts.js';

const RESERVATIONS_KEY = 'fabulous_cuts_appointments';
const RR_CURSOR_KEY = 'foundation_booking_rr_cursor';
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

function getDynamicBarbers() {
  const metaById = new Map(FABULOUS_BARBERS.map((b) => [b.id, b]));
  const cfgPros = configManager.current?.calendarBooking?.providers;
  const activePros = (Array.isArray(cfgPros) && cfgPros.length > 0
    ? cfgPros.filter((p) => p && p.active !== false && p.id !== 'any').map((p) => {
        const meta = metaById.get(p.id) || {};
        return {
          ...meta,
          ...p,
          displayName: p.displayName || meta.displayName || String(p.name || 'Specialist').split(' ')[0],
          weeklyHours: p.weeklyHours || meta.weeklyHours || { 0: [10, 17], 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 17], 6: [9, 17] },
          scheduleSummary: p.scheduleSummary || meta.scheduleSummary || 'Active Weekly Schedule'
        };
      })
    : FABULOUS_BARBERS.filter((b) => b.id !== 'any')
  );
  const anyEntry = FABULOUS_BARBERS.find((b) => b.id === 'any') || {
    id: 'any',
    name: 'First Available (Fair Round-Robin)',
    displayName: 'Fair Round-Robin',
    role: 'Automatic Rotation',
    scheduleSummary: 'Mon–Thu 9–7 • Fri–Sat 9–5 • Sun 10–5',
    weeklyHours: { 0: [10, 17], 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 17], 6: [9, 17] }
  };
  return [anyEntry, ...activePros];
}

function getShiftRangeForBarberAndDay(barber, dayOfWeek) {
  if (!barber || !barber.weeklyHours) return [9, 17];
  return barber.weeklyHours[dayOfWeek] || barber.weeklyHours[String(dayOfWeek)] || null;
}

function parseSlotToMinutes(label) {
  const m12 = String(label || '').match(/^(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (m12) {
    let h = Number(m12[1]);
    const min = Number(m12[2]);
    const mer = m12[3].toUpperCase();
    if (mer === 'PM' && h < 12) h += 12;
    if (mer === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  }
  const m24 = String(label || '').match(/^(\d{1,2}):(\d{2})/);
  if (m24) return Number(m24[1]) * 60 + Number(m24[2]);
  return -1;
}

function formatMinutes12(totalMin) {
  const h = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayH = h > 12 ? h - 12 : (h === 0 ? 12 : h);
  return `${displayH}:${String(min).padStart(2, '0')} ${suffix}`;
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
  localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(list.slice(0, 30)));
  return list;
}

function pickFairRoundRobin(availablePros, allWorkingPros) {
  if (!availablePros.length) return null;
  if (availablePros.length === 1) return availablePros[0];
  let lastId = '';
  try { lastId = localStorage.getItem(RR_CURSOR_KEY) || ''; } catch (_) {}
  const availSet = new Set(availablePros.map((p) => p.id));
  const fullIds = allWorkingPros.map((p) => p.id);
  const lastIdx = lastId ? fullIds.indexOf(lastId) : -1;
  for (let step = 1; step <= fullIds.length; step++) {
    const candId = fullIds[(lastIdx + step) % fullIds.length];
    if (availSet.has(candId)) {
      return availablePros.find((p) => p.id === candId) || availablePros[0];
    }
  }
  return availablePros[0];
}

function getStackedSlotsForBarberAndDay(barber, allPros, iso, dayOfWeek, totalDurationMin) {
  const targetPros = barber.id === 'any' ? allPros.filter((p) => p.id !== 'any') : [barber];
  const shifts = targetPros
    .map((p) => ({ p, range: getShiftRangeForBarberAndDay(p, dayOfWeek) }))
    .filter((x) => Array.isArray(x.range) && x.range.length >= 2);
  if (!shifts.length) return [];

  const existing = loadSavedReservations().filter((r) => r.date === iso);
  const minStart = Math.min(...shifts.map((x) => x.range[0] * 60));
  const maxEnd = Math.max(...shifts.map((x) => x.range[1] * 60));
  const slots = [];

  for (let startMin = minStart; startMin + totalDurationMin <= maxEnd; startMin += 30) {
    const endMin = startMin + totalDurationMin;
    const openPros = shifts
      .filter(({ p, range }) => {
        if (startMin < range[0] * 60 || endMin > range[1] * 60) return false;
        const conflict = existing.some((r) => {
          if (r.assignedBarberId && r.assignedBarberId !== p.id) return false;
          if (!r.assignedBarberId && r.barberId !== p.id) return false;
          const rStart = Number.isFinite(r.startMin) ? r.startMin : parseSlotToMinutes(r.timeSlot);
          const rDur = Number(r.durationMin) || 30;
          if (rStart < 0) return false;
          return startMin < rStart + rDur && rStart < endMin;
        });
        return !conflict;
      })
      .map(({ p }) => p);

    if (openPros.length > 0) {
      const h = Math.floor(startMin / 60);
      const m = startMin % 60;
      slots.push({
        time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
        label: `${formatMinutes12(startMin)} – ${formatMinutes12(endMin)}`,
        shortLabel: formatMinutes12(startMin),
        startMin,
        endMin,
        availableProviders: openPros
      });
    }
  }
  return slots;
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
        <strong style="color: #F8F7F4; display: block; font-size: 0.9rem;">${escapeHTML(r.serviceTitle)} (${Number(r.durationMin || 30)} min) &bull; ${escapeHTML(r.barberName)}</strong>
        <span style="font-size: 0.8rem; color: #A8A8B3;">📅 ${escapeHTML(r.date)} at ${escapeHTML(r.timeSlot)} ${r.assignedVia === 'round_robin' ? '• Round-Robin Assigned' : ''} ${r.notes ? `• "${escapeHTML(r.notes)}"` : ''}</span>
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
  const addSvcBtn = document.getElementById('btn-add-stacked-service');
  const stackedPillsEl = document.getElementById('fc-stacked-services-pills');
  const stackedDurBadgeEl = document.getElementById('fc-stacked-duration-badge');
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

  const dynamicBarbers = getDynamicBarbers();
  const workingBarbers = dynamicBarbers.filter((b) => b.id !== 'any');
  const getBarberById = (id) => dynamicBarbers.find((b) => b.id === id) || dynamicBarbers[0];

  // Stacked services state
  const preSvc = sessionStorage.getItem('fc_selected_service');
  let selectedServiceIds = [
    preSvc && FABULOUS_SERVICES.some((s) => s.id === preSvc) ? preSvc : FABULOUS_SERVICES[0].id
  ];
  let currentSlotMap = new Map();

  function getStackedSummary() {
    const picked = selectedServiceIds
      .map((id) => FABULOUS_SERVICES.find((s) => s.id === id))
      .filter(Boolean);
    if (!picked.length) picked.push(FABULOUS_SERVICES[0]);
    const totalDurationMin = Math.min(
      360,
      picked.reduce((sum, s) => sum + (parseInt(s.duration, 10) || 30), 0)
    );
    const regularPrice = picked.reduce((sum, s) => sum + Number(s.price || 0), 0);
    const promo = (promoInput?.value || '').trim().toUpperCase();
    const eligibleDiscount = promo === 'SAVE5' && picked.some((s) => s.onlinePrice < s.price) ? 5 : 0;
    const finalPrice = Math.max(0, regularPrice - eligibleDiscount);
    return {
      services: picked.map((s) => ({
        id: s.id,
        title: s.title,
        durationMin: parseInt(s.duration, 10) || 30,
        price: Number(s.price || 0)
      })),
      title: picked.map((s) => s.title).join(' + '),
      totalDurationMin,
      regularPrice,
      eligibleDiscount,
      finalPrice
    };
  }

  function renderStackedPills() {
    const stacked = getStackedSummary();
    if (stackedDurBadgeEl) {
      stackedDurBadgeEl.textContent = `${stacked.services.length} ${stacked.services.length === 1 ? 'service' : 'services'} • ${stacked.totalDurationMin} min total`;
    }
    if (stackedPillsEl) {
      stackedPillsEl.innerHTML = stacked.services.map((s, idx) => `
        <span style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgba(200,30,43,0.18); border: 1px solid rgba(200,30,43,0.55); color: #F8F7F4; font-size: 0.78rem; font-weight: 700;">
          <span>${escapeHTML(s.title)} (${s.durationMin}m · $${s.price})</span>
          ${stacked.services.length > 1 ? `<button type="button" class="fc-remove-svc-pill" data-idx="${idx}" aria-label="Remove ${escapeHTML(s.title)}" style="background: none; border: none; color: #FCA5A5; cursor: pointer; font-weight: 900; padding: 0 2px; line-height: 1;">&times;</button>` : ''}
        </span>
      `).join('');

      stackedPillsEl.querySelectorAll('.fc-remove-svc-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (selectedServiceIds.length > 1) {
            selectedServiceIds.splice(i, 1);
            if (serviceSelect && selectedServiceIds[0]) serviceSelect.value = selectedServiceIds[0];
            updateSummaryAndSlots();
          }
        });
      });
    }
  }

  // 1. Populate Categorized Full 4-Category Service Menu (<optgroup>)
  if (serviceSelect) {
    serviceSelect.innerHTML = FABULOUS_MENU_CATEGORIES.map((cat) => {
      const catItems = FABULOUS_SERVICES.filter((s) => s.category === cat);
      return `<optgroup label="${escapeHTML(cat)}">${catItems.map(
        (s) => `<option value="${s.id}">${escapeHTML(s.title)} (${escapeHTML(s.duration)}) — ${escapeHTML(s.priceDisplay || `$${s.price}`)}</option>`
      ).join('')}</optgroup>`;
    }).join('');
    serviceSelect.value = selectedServiceIds[0];
  }

  // 2. Populate Dynamic Roster + Fair Round-Robin Default
  if (barberSelect) {
    barberSelect.innerHTML = dynamicBarbers.map(
      (b) => `<option value="${b.id}">${escapeHTML(b.name)} — ${escapeHTML(b.role)}</option>`
    ).join('');
    const preBarber = sessionStorage.getItem('fc_selected_barber');
    if (preBarber && dynamicBarbers.some((b) => b.id === preBarber)) {
      barberSelect.value = preBarber;
    } else {
      barberSelect.value = 'any';
    }
  }

  function updateSummary() {
    renderStackedPills();
    const stacked = getStackedSummary();
    const barber = getBarberById(barberSelect?.value);

    const svcNameEl = document.getElementById('fc-summary-service-name');
    const barberNameEl = document.getElementById('fc-summary-barber-name');
    const origEl = document.getElementById('fc-summary-orig-price');
    const finalEl = document.getElementById('fc-summary-final-price');

    if (svcNameEl) svcNameEl.textContent = stacked.title;
    if (barberNameEl) barberNameEl.textContent = `${barber.id === 'any' ? 'Assignment: Fair Round-Robin' : `Pro: ${barber.name}`} • ${stacked.totalDurationMin} min total`;
    if (shiftTextEl) shiftTextEl.textContent = `${barber.displayName || barber.name}: ${barber.scheduleSummary}`;
    if (origEl) {
      origEl.textContent = `$${stacked.regularPrice}`;
      origEl.style.display = stacked.eligibleDiscount > 0 ? 'inline' : 'none';
    }
    if (finalEl) finalEl.textContent = `$${stacked.finalPrice}`;
  }

  function findNextAvailableDateForBarber(barber, totalDurationMin) {
    const probe = new Date();
    probe.setHours(0, 0, 0, 0);
    probe.setDate(probe.getDate() + 1);
    for (let i = 0; i < 14; i++) {
      const iso = `${probe.getFullYear()}-${String(probe.getMonth() + 1).padStart(2, '0')}-${String(probe.getDate()).padStart(2, '0')}`;
      const slots = getStackedSlotsForBarberAndDay(barber, dynamicBarbers, iso, probe.getDay(), totalDurationMin);
      if (slots.length > 0) return { iso, dow: probe.getDay() };
      probe.setDate(probe.getDate() + 1);
    }
    const iso = `${probe.getFullYear()}-${String(probe.getMonth() + 1).padStart(2, '0')}-${String(probe.getDate()).padStart(2, '0')}`;
    return { iso, dow: probe.getDay() };
  }

  // 3. Barber-Shift-Aware Multi-Month Calendar
  function renderCalendar() {
    if (!calendarWrapper) return;
    const barber = getBarberById(barberSelect?.value);
    const stacked = getStackedSummary();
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

      for (let pad = 0; pad < firstDay; pad++) daysGrid += `<div></div>`;

      for (let day = 1; day <= daysInMonth; day++) {
        const cellDate = new Date(year, month, day);
        const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isPast = cellDate < today;
        const shiftSlots = isPast ? [] : getStackedSlotsForBarberAndDay(barber, dynamicBarbers, iso, cellDate.getDay(), stacked.totalDurationMin);
        const isUnavailable = isPast || shiftSlots.length === 0;
        const isSelected = !isUnavailable && dateInput?.value === iso;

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
            title="${isUnavailable ? `No open ${stacked.totalDurationMin}-min block on this day` : `${shiftSlots.length} open ${stacked.totalDurationMin}-min slot(s)`}"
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
    const stacked = getStackedSummary();
    const durationMin = stacked.totalDurationMin;
    currentSlotMap = new Map();

    try {
      const res = await fetch(`/api/calendar-booking?date=${encodeURIComponent(iso)}&durationMin=${durationMin}&providerId=${encodeURIComponent(barber.id)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.slots) && data.slots.length > 0 && data.liveWorkspaceSync) {
          timeslotSelect.innerHTML = data.slots.map((s) => {
            const openCount = (s.availableProviders || []).length;
            currentSlotMap.set(s.label, s);
            return `<option value="${escapeHTML(s.label)}" data-time="${escapeHTML(s.time)}">${escapeHTML(s.label)} (${durationMin} min)${barber.id === 'any' && openCount > 0 ? ` — ${openCount} open` : ''}</option>`;
          }).join('');
          return;
        }
      }
    } catch (_) {}

    const localSlots = getStackedSlotsForBarberAndDay(barber, dynamicBarbers, iso, dow, durationMin);
    if (!localSlots.length) {
      timeslotSelect.innerHTML = `<option value="">No ${durationMin}-min slot fits this day — choose another date or fewer stacked services</option>`;
      return;
    }
    timeslotSelect.innerHTML = localSlots.map((s) => {
      currentSlotMap.set(s.label, s);
      const countNote = barber.id === 'any' ? ` (${s.availableProviders.length} pro${s.availableProviders.length === 1 ? '' : 's'} open)` : '';
      return `<option value="${escapeHTML(s.label)}" data-time="${escapeHTML(s.time)}">${escapeHTML(s.label)}${countNote}</option>`;
    }).join('');
  }

  function updateSummaryAndSlots() {
    const barber = getBarberById(barberSelect?.value);
    const stacked = getStackedSummary();
    updateSummary();
    const curIso = dateInput?.value;
    const curDt = curIso ? new Date(`${curIso}T12:00:00`) : null;
    if (!curDt || getStackedSlotsForBarberAndDay(barber, dynamicBarbers, curIso, curDt.getDay(), stacked.totalDurationMin).length === 0) {
      const next = findNextAvailableDateForBarber(barber, stacked.totalDurationMin);
      if (dateInput) dateInput.value = next.iso;
      refreshTimeslotsForDate(next.iso, next.dow);
    } else {
      refreshTimeslotsForDate(curIso, curDt.getDay());
    }
    renderCalendar();
  }

  serviceSelect?.addEventListener('change', () => {
    const val = serviceSelect.value;
    if (selectedServiceIds.length <= 1) selectedServiceIds = [val];
    else selectedServiceIds[0] = val;
    updateSummaryAndSlots();
  });

  addSvcBtn?.addEventListener('click', () => {
    const val = serviceSelect?.value;
    if (!val) return;
    if (selectedServiceIds.length >= 6) {
      toast.warning('Maximum 6 stacked services per booking.');
      return;
    }
    selectedServiceIds.push(val);
    updateSummaryAndSlots();
  });

  barberSelect?.addEventListener('change', updateSummaryAndSlots);
  promoInput?.addEventListener('input', updateSummary);

  updateSummaryAndSlots();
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

  // 4. Submit Stacked Chair Reservation (Google Calendar Sync + Fair Round-Robin Assignment)
  apptForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('appt-name')?.value.trim() || '';
    const email = document.getElementById('appt-email')?.value.trim() || '';
    const phone = document.getElementById('appt-phone')?.value.trim() || '';
    const date = dateInput?.value || '';
    const timeSlot = timeslotSelect?.value || '';
    const rawTime = timeslotSelect?.selectedOptions?.[0]?.dataset?.time || timeSlot;
    const promo = (promoInput?.value || '').trim().toUpperCase();
    const notes = document.getElementById('appt-notes')?.value.trim() || '';

    if (!name || !email || !date || !timeSlot) {
      toast.error('Please fill in your name, email, date, and an open shift time slot.');
      return;
    }

    const stacked = getStackedSummary();
    const barber = getBarberById(barberSelect?.value);
    const durationMin = stacked.totalDurationMin;
    const slotInfo = currentSlotMap.get(timeSlot);

    let lastAssignedProviderId = '';
    try { lastAssignedProviderId = localStorage.getItem(RR_CURSOR_KEY) || ''; } catch (_) {}

    let gcalSynced = false;
    let assignedBarberId = barber.id;
    let assignedBarberName = barber.name;
    let assignedVia = barber.id === 'any' ? 'round_robin' : 'direct';

    try {
      const calRes = await fetch('/api/calendar-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: barber.id,
          date,
          time: rawTime,
          durationMin,
          serviceName: stacked.title,
          services: stacked.services,
          assignmentMode: 'round_robin',
          lastAssignedProviderId,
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
          if (calData.provider?.id) assignedBarberId = calData.provider.id;
          if (calData.provider?.name) assignedBarberName = calData.provider.name;
          if (calData.booking?.assignedVia) assignedVia = calData.booking.assignedVia;
        }
      }
    } catch (_) {}

    // Local fair round-robin assignment if server wasn't live or returned 'any'
    if (barber.id === 'any' && (!assignedBarberId || assignedBarberId === 'any')) {
      const openPros = slotInfo?.availableProviders || workingBarbers;
      const picked = pickFairRoundRobin(openPros, workingBarbers);
      if (picked) {
        assignedBarberId = picked.id;
        assignedBarberName = picked.name;
        assignedVia = 'round_robin';
      }
    }

    if (barber.id === 'any' && assignedBarberId && assignedBarberId !== 'any') {
      try { localStorage.setItem(RR_CURSOR_KEY, assignedBarberId); } catch (_) {}
    }

    const startMin = Number.isFinite(slotInfo?.startMin) ? slotInfo.startMin : parseSlotToMinutes(rawTime);
    const record = {
      id: `appt_${Date.now()}`,
      name,
      email,
      phone,
      serviceIds: selectedServiceIds.slice(),
      serviceTitle: stacked.title,
      durationMin,
      startMin,
      barberId: barber.id,
      assignedBarberId,
      barberName: assignedBarberName,
      assignedVia,
      date,
      timeSlot,
      promoCode: promo,
      regularPrice: stacked.regularPrice,
      finalPrice: stacked.finalPrice,
      notes,
      paymentStatus: gcalSynced
        ? (stacked.eligibleDiscount > 0 ? 'Google Calendar Synced (SAVE5 Applied)' : 'Google Calendar Synced')
        : (stacked.eligibleDiscount > 0 ? 'Confirmed (SAVE5 Applied)' : 'Confirmed (Pay In-Shop)'),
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
      const rrMsg = assignedVia === 'round_robin' ? ' (assigned via Fair Round-Robin)' : '';
      toast.success(`Chair confirmed: ${stacked.title} (${durationMin} min) with ${assignedBarberName}${rrMsg} on ${date} at ${timeSlot} — $${stacked.finalPrice}!`);
      apptForm.reset();
      if (promoInput) promoInput.value = 'SAVE5';
      selectedServiceIds = [FABULOUS_SERVICES[0].id];
      if (serviceSelect) serviceSelect.value = selectedServiceIds[0];
      updateSummaryAndSlots();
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
