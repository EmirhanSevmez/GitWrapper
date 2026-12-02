import { L } from '../i18n/index.js';

// Sayı ve tarih biçimi geçerli dile göre (en-US: 1,234 ve "September 14"; tr-TR: 1.234 ve "14 Eylül").
export const fmt = (n) => new Intl.NumberFormat(L().locale).format(n);

export const peak = (arr) => arr.reduce((best, v, i) => (v > arr[best] ? i : best), 0);
export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
export const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
export const hourLabel = (h) => `${String(h).padStart(2, '0')}:00`;

/** 'YYYY-MM-DD' -> 'September 14' / '14 Eylül' (month 'short' ise kısa ay adı) */
export const dayLabel = (iso, month = 'long') => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString(L().locale, { month, day: 'numeric', timeZone: 'UTC' }) : '');

/** Günün saatini 4 vakte böler; en baskın vaktin kimliğini ve payını döner (etiket dil sözlüğünde: hours.parts). */
export function dayPart(byHour) {
  const parts = [
    { id: 'night', hours: [22, 23, 0, 1, 2, 3, 4] }, // persona.js ile aynı tanım (22:00-05:00)
    { id: 'morning', hours: [5, 6, 7, 8, 9, 10, 11] },
    { id: 'afternoon', hours: [12, 13, 14, 15, 16, 17] },
    { id: 'evening', hours: [18, 19, 20, 21] },
  ];
  const total = sum(byHour);
  const scored = parts.map((p) => ({ ...p, share: pct(sum(p.hours.map((h) => byHour[h])), total) }));
  return scored.reduce((a, b) => (b.share > a.share ? b : a));
}

/** Yıl boyunca hiç katkı yok mu (commit, PR, issue dahil; takvim toplamı). */
export const isQuiet = (w) => w.totals.commits === 0 && sum(w.calendar.map((d) => d.count)) === 0;
