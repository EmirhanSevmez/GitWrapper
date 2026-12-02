import { WEEKDAYS, dayPart, peak } from './stats.js';

// Tahmin soruları: saf ve deterministik. Her biri { q, options, answer } döner (answer = doğru şıkkın indeksi).

/** En yüksek 4 değerin indeksleri, doğal sırada (doğru cevap hep ilk şık olmasın). */
const top4 = (values) => values.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 4).map((x) => x[1]).sort((a, b) => a - b);

export function weekdayQuiz(w) {
  const idx = top4(w.byWeekday);
  return { q: 'Which day did you contribute the most?', options: idx.map((i) => WEEKDAYS[i]), answer: idx.indexOf(peak(w.byWeekday)) };
}

const PARTS = ['morning', 'afternoon', 'evening', 'night'];
export function hoursQuiz(w) {
  return { q: 'When do most of your commits land?', options: ['Morning', 'Afternoon', 'Evening', 'Late night'], answer: PARTS.indexOf(dayPart(w.byHour).id) };
}

export function languageQuiz(w) {
  const names = w.languages.slice(0, 4).map((l) => l.name).sort();
  return { q: 'Which language did you use most?', options: names, answer: names.indexOf(w.languages[0].name) };
}
