import { WEEKDAYS } from './constants.js';

export function getWeekdayName(dayIndex, short = false) {
  const found = WEEKDAYS.find((d) => d.value === Number(dayIndex));
  if (!found) return '';
  return short ? found.short : found.label;
}

export function formatTime12h(hhmm) {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatBookingDate(dateStr) {
  if (!dateStr) return '';
  const clean = String(dateStr).slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const localDate = new Date(Date.UTC(y, m - 1, d));
  return localDate.toLocaleDateString('en-US', {
    timeZone: 'UTC', weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatRelativeTime(iso) {
  if (!iso) return '';
  const dt = new Date(iso);
  const diffMs = Date.now() - dt.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDateTime(iso);
}

export function getInitials(name) {
  if (!name) return 'SS';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

/**
 * Generates upcoming YYYY-MM-DD dates (next 21 days) matching a tutor's available weekdays.
 */
export function getUpcomingDatesForAvailability(availabilitySlots = [], daysAhead = 21) {
  const availableDays = new Set(availabilitySlots.map((s) => Number(s.dayOfWeek)));
  if (availableDays.size === 0) return [];

  const dates = [];
  const now = new Date();
  const today = new Date(now.getTime()+300*60000);
  for (let offset = 0; offset <= daysAhead; offset++) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offset));
    const dow = d.getUTCDay();
    if (availableDays.has(dow) && availabilitySlots.some(s => Number(s.dayOfWeek) === dow && buildBookableIntervals(s.startTime, s.endTime, d.toISOString().slice(0,10), now).length)) {
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      const iso = `${y}-${m}-${day}`;
      dates.push({
        date: iso,
        dayOfWeek: dow,
        label: d.toLocaleDateString('en-US', {
          timeZone: 'UTC', weekday: 'short',
          month: 'short',
          day: 'numeric'
        }),
        slots: availabilitySlots.filter((s) => Number(s.dayOfWeek) === dow)
      });
    }
  }
  return dates;
}

/**
 * Splits a tutor availability window (e.g., 10:00 - 13:00) into selectable 1-hour session slots.
 */
export function localDateKey(d = new Date()) {
  d = new Date(d.getTime()+300*60000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
}

export function buildBookableIntervals(startTime, endTime, selectedDate = null, now = new Date()) {
  if (![startTime, endTime].every(t => typeof t === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(t))) return [];
  if (selectedDate && selectedDate < localDateKey(now)) return [];
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  const intervals = [];

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const toHHMM = (mins) =>
    `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

  if (endMins - startMins <= 60) {
    if (selectedDate !== todayIso || startMins > currentMins) {
      intervals.push({ startTime, endTime });
    }
    return intervals;
  }

  for (let cursor = startMins; cursor + 60 <= endMins; cursor += 60) {
    if (selectedDate === todayIso && cursor <= currentMins) continue;
    intervals.push({
      startTime: toHHMM(cursor),
      endTime: toHHMM(cursor + 60)
    });
  }

  return intervals;
}
