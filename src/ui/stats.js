export const fmt = (n) => new Intl.NumberFormat('en-US').format(n);
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const peak = (arr) => arr.reduce((best, v, i) => (v > arr[best] ? i : best), 0);
export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
export const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
export const hourLabel = (h) => `${String(h).padStart(2, '0')}:00`;

/** 'YYYY-MM-DD' -> 'September 14' (month 'short' ise 'Sep 14') */
export const dayLabel = (iso, month = 'long') => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month, day: 'numeric', timeZone: 'UTC' }) : '');

/** Günün saatini 4 vakte böler; en baskın vakti ve payını döner. */
export function dayPart(byHour) {
  const parts = [
    { id: 'night', label: 'Night (10pm to 5am)', hours: [22, 23, 0, 1, 2, 3, 4] }, // persona.js ile aynı tanım (22:00-05:00)
    { id: 'morning', label: 'Morning (5am to noon)', hours: [5, 6, 7, 8, 9, 10, 11] },
    { id: 'afternoon', label: 'Afternoon (noon to 6pm)', hours: [12, 13, 14, 15, 16, 17] },
    { id: 'evening', label: 'Evening (6pm to 10pm)', hours: [18, 19, 20, 21] },
  ];
  const total = sum(byHour);
  const scored = parts.map((p) => ({ ...p, share: pct(sum(p.hours.map((h) => byHour[h])), total) }));
  return scored.reduce((a, b) => (b.share > a.share ? b : a));
}

/** Yıl boyunca hiç katkı yok mu (commit, PR, issue dahil; takvim toplamı). */
export const isQuiet = (w) => w.totals.commits === 0 && sum(w.calendar.map((d) => d.count)) === 0;
