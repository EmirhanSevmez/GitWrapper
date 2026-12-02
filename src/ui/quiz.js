import en from '../i18n/en.js';
import { dayPart, peak } from './stats.js';

// Tahmin soruları: saf ve deterministik. Her biri { q, options, answer } döner (answer = doğru şıkkın indeksi). t: dil sözlüğü.

/** En yüksek 4 değerin indeksleri, doğal sırada (doğru cevap hep ilk şık olmasın). start: haftanın ilk günü. */
const top4 = (values, start = 0) => values.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 4).map((x) => x[1]).sort((a, b) => ((a - start + 7) % 7) - ((b - start + 7) % 7));

export function weekdayQuiz(w, t = en) {
  const idx = top4(w.byWeekday, t.weekStart);
  return { q: t.quiz.weekday, options: idx.map((i) => t.weekdays[i]), answer: idx.indexOf(peak(w.byWeekday)) };
}

const PARTS = ['morning', 'afternoon', 'evening', 'night'];
export function hoursQuiz(w, t = en) {
  return { q: t.quiz.hours, options: t.quiz.hourOptions, answer: PARTS.indexOf(dayPart(w.byHour).id) };
}

export function languageQuiz(w, t = en) {
  const names = w.languages.slice(0, 4).map((l) => l.name).sort();
  return { q: t.quiz.language, options: names, answer: names.indexOf(w.languages[0].name) };
}
