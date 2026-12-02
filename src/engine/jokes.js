import en from '../i18n/en.js';

// Veriden çıkan şakalar. Saf işlevler; aynı veri hep aynı satırı verir. Cümleler dil sözlüğünde (t).

/** En sık kullanılan kelimelerden en çok 2 itiraf satırı. */
export function confessions(topWords, t = en) {
  const lines = t.messages.confessions;
  return topWords.filter((w) => w.count > 1 && lines[w.word.toLowerCase()]).slice(0, 2).map((w) => lines[w.word.toLowerCase()](w.count));
}

/** İlk ve son katkı arasındaki en uzun katkısız dönem. Yoksa null. */
export function longestGap(calendar) {
  const first = calendar.findIndex((d) => d.count > 0);
  const last = calendar.findLastIndex((d) => d.count > 0);
  let best = null;
  for (let i = first, run = 0; first >= 0 && i <= last; i++) {
    run = calendar[i].count > 0 ? 0 : run + 1;
    if (run > (best?.days ?? 0)) best = { days: run, start: calendar[i - run + 1].date, end: calendar[i].date };
  }
  return best;
}

export const gapQuip = (days, t = en) => t.records.gapQuips[days >= 60 ? 2 : days >= 21 ? 1 : 0];

// Kartın "roast" sürümü: persona kimliğine göre tek cümle (persona.js ile aynı kimlikler).
export const ROASTS = en.persona.roasts;
