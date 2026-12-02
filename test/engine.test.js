import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCommits } from '../src/engine/analyze.js';
import { pickPersona } from '../src/engine/persona.js';
import { summarize } from '../src/engine/summarize.js';
import { isValidUsername } from '../src/data/github.js';

const c = (date, msg = 'fix bug', sha = date + msg) => ({ sha, commit: { author: { date }, message: msg } });

test('username validation', () => {
  for (const ok of ['octocat', 'a', 'a-b', 'A1-b2', 'x'.repeat(39)]) assert.ok(isValidUsername(ok), ok);
  for (const bad of ['', '-a', 'a-', 'a--b', 'a b', 'a/b', 'a_b', 'x'.repeat(40), '../etc', null]) assert.ok(!isValidUsername(bad), String(bad));
});

test('analyzeCommits: empty input', () => {
  const r = analyzeCommits([], 2026);
  assert.equal(r.byHour.length, 24);
  assert.equal(r.byHour.reduce((a, b) => a + b, 0), 0);
  assert.deepEqual(r.messages, { shortest: null, longest: null, topWords: [] });
});

test('analyzeCommits: local hour from the offset, other years and duplicate shas ignored', () => {
  const r = analyzeCommits([
    c('2026-03-02T23:30:00-05:00'), // yerel saat 23, UTC'de ertesi gün
    c('2025-12-31T23:59:59-08:00', 'old'),
    c('2026-03-03T08:00:00Z', 'a', 's1'), c('2026-03-03T08:00:00Z', 'a', 's1'),
  ], 2026);
  assert.equal(r.byHour[23], 1);
  assert.equal(r.byHour[8], 1);
  assert.equal(r.byHour.reduce((a, b) => a + b, 0), 2);
});

test('analyzeCommits: messages use first line only, skip merges, count words', () => {
  const r = analyzeCommits([c('2026-01-02T10:00:00Z', 'fix\n\nlong body'), c('2026-01-03T10:00:00Z', 'Merge branch main'), c('2026-01-04T10:00:00Z', 'fix the parser please')], 2026);
  assert.equal(r.messages.shortest, 'fix');
  assert.equal(r.messages.longest, 'fix the parser please');
  assert.deepEqual(r.messages.topWords[0], { word: 'fix', count: 2 });
});

test('analyzeCommits: non-ASCII letters stay whole in words', () => {
  const r = analyzeCommits([c('2026-01-02T10:00:00Z', 'Düzeltme: şişme hatası'), c('2026-01-03T10:00:00Z', 'düzeltme')], 2026);
  assert.deepEqual(r.messages.topWords[0], { word: 'düzeltme', count: 2 });
  assert.ok(r.messages.topWords.some((w) => w.word === 'şişme'));
});

const base = (over = {}) => ({
  year: 2026, totals: { commits: 300, prs: 2, issues: 0, starsEarned: 0, reposCreated: 0 },
  calendar: Array.from({ length: 365 }, (_, i) => ({ date: 'd' + i, count: 0 })),
  byHour: [...Array(24)].map((_, h) => (h >= 10 && h <= 17 ? 30 : 0)), byWeekday: [0, 60, 60, 60, 60, 60, 0],
  streak: { longest: 3, start: 'a', end: 'b' }, topRepos: [{ name: 'x', commits: 100 }], languages: [{ name: 'Go', share: 1 }], ...over,
});
const night = [...Array(24)].map((_, h) => (h >= 22 || h < 5 ? 20 : 1));

test('persona thresholds', () => {
  assert.equal(pickPersona(base()).id, 'steady-hand');
  assert.equal(pickPersona(base({ totals: { commits: 5, prs: 0 } })).id, 'ghost');
  assert.equal(pickPersona(base({ streak: { longest: 40, start: 'a', end: 'b' } })).id, 'streak-machine');
  assert.equal(pickPersona(base({ calendar: Array.from({ length: 365 }, (_, i) => ({ date: 'd' + i, count: i < 210 ? 1 : 0 })) })).id, 'marathoner');
  assert.equal(pickPersona(base({ byHour: night })).id, 'night-owl');
  assert.equal(pickPersona(base({ byHour: [...Array(24)].map((_, h) => (h >= 5 && h < 9 ? 20 : 1)) })).id, 'early-bird');
  assert.equal(pickPersona(base({ byWeekday: [50, 5, 5, 5, 5, 5, 50] })).id, 'weekend-warrior');
  assert.equal(pickPersona(base({ topRepos: [{ name: 'x', commits: 250 }] })).id, 'one-repo-loyalist');
  assert.equal(pickPersona(base({ totals: { commits: 300, prs: 120 } })).id, 'pr-diplomat');
  assert.equal(pickPersona(base({ languages: [1, 2, 3, 4].map((i) => ({ name: 'L' + i, share: 0.25 })) })).id, 'polyglot');
});

test('persona with byHour null: works, hour-based personas are not candidates', () => {
  assert.equal(pickPersona(base({ byHour: null })).id, 'steady-hand');
  assert.equal(pickPersona(base({ byHour: null, byWeekday: [50, 5, 5, 5, 5, 5, 50] })).id, 'weekend-warrior');
  const p = pickPersona(base({ byHour: null, totals: { commits: 5, prs: 0 } }));
  assert.equal(p.id, 'ghost');
  assert.ok(p.reasons.length >= 2);
});

test('persona is deterministic and reasons carry real numbers', () => {
  const w = base({ byHour: night });
  const a = pickPersona(w), b = pickPersona(structuredClone(w));
  assert.deepEqual(a, b);
  assert.ok(a.reasons.length >= 2 && a.reasons.every((r) => /\d/.test(r)));
});

test('summarize: days after today stay in the calendar but are ignored by all stats', () => {
  const now = new Date();
  const year = now.getUTCFullYear();
  const next = new Date(now.getTime() + 864e5).toISOString().slice(0, 10);
  const u = {
    login: 'a', name: null, avatarUrl: 'u', createdAt: 'c', followers: { totalCount: 0 }, publicRepos: { totalCount: 0 }, repositories: { nodes: [] },
    contributionsCollection: { totalCommitContributions: 0, totalPullRequestContributions: 0, totalIssueContributions: 0, commitContributionsByRepository: [],
      contributionCalendar: { weeks: [{ contributionDays: [{ date: next, contributionCount: 50 }] }] } },
  };
  const w = summarize(u, year);
  assert.ok(w.calendar.length >= 365);
  if (next.startsWith(String(year))) {
    assert.equal(w.calendar.find((d) => d.date === next).count, 0);
    assert.equal(w.busiestDay, null);
    assert.equal(w.streak.longest, 0);
    assert.equal(w.byWeekday.reduce((a, b) => a + b, 0), 0);
  }
});
