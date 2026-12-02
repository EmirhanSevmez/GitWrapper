import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mockWrapped as w } from '../src/contract.js';
import { badgesFor } from '../src/engine/badges.js';
import { confessions, longestGap, ROASTS } from '../src/engine/jokes.js';
import { pickPersona } from '../src/engine/persona.js';
import { hoursQuiz, languageQuiz, weekdayQuiz } from '../src/ui/quiz.js';

const earned = (x) => badgesFor(x).filter((b) => b.earned).map((b) => b.id);

test('badges: earned set follows the data', () => {
  assert.deepEqual(earned(w), ['centurion', 'on-a-roll', 'big-day', '3am-club', 'polyglot', 'team-player', 'star-collector', 'fresh-start']);
});

test('badges: no hour data drops the hour badge instead of locking it', () => {
  const ids = badgesFor({ ...w, byHour: null }).map((b) => b.id);
  assert.equal(ids.includes('3am-club'), false);
  assert.equal(ids.length, 10);
});

test('quiz: the marked answer is the real top value', () => {
  const d = weekdayQuiz(w);
  assert.equal(d.options[d.answer], 'Tuesday'); // byWeekday en yüksek: 140
  assert.equal(d.options.length, 4);
  const h = hoursQuiz(w);
  assert.equal(h.options[h.answer], 'Afternoon'); // 12-17 arası en yüksek pay (293 commit)
  const l = languageQuiz(w);
  assert.equal(l.options[l.answer], 'TypeScript');
});

test('jokes: gap, confessions, roasts', () => {
  const cal = [1, 0, 0, 2, 0, 0, 0, 1, 0].map((count, i) => ({ date: `2026-01-0${i + 1}`, count }));
  assert.deepEqual(longestGap(cal), { days: 3, start: '2026-01-05', end: '2026-01-07' }); // sondaki boş gün sayılmaz
  assert.equal(longestGap(cal.map((d) => ({ ...d, count: 0 }))), null);
  assert.equal(longestGap(cal.map((d) => ({ ...d, count: 1 }))), null);
  assert.equal(confessions([{ word: 'Fix', count: 3 }, { word: 'auth', count: 9 }, { word: 'wip', count: 1 }]).length, 1);
  assert.ok(ROASTS[pickPersona(w).id]);
  assert.equal(Object.keys(ROASTS).length, 10);
});
