import { mockWrapped } from '../contract.js';

// Yalnızca geliştirmede (load.js import.meta.env.DEV ile yükler); üretim paketine girmez.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (code, resetAt) => Object.assign(new Error(code), { code, resetAt });

/** mock: '1' | 'long' | 'nohours' | 'empty' | 'notfound' | 'ratelimit' | 'network' */
export async function mockLoad(username, year, onProgress, mock) {
  const steps = ['Finding your profile', 'Counting commits', 'Reading commit messages'];
  for (let i = 0; i < steps.length; i++) {
    onProgress({ step: steps[i], done: i, total: steps.length });
    await sleep(400);
  }
  if (mock === 'notfound' || mock === 'network') throw fail(mock.toUpperCase());
  if (mock === 'ratelimit') throw fail('RATE_LIMIT', new Date(Date.now() + 95000));
  const w = { ...mockWrapped, user: { ...mockWrapped.user, login: username || mockWrapped.user.login } };
  if (mock === 'long') { // uzun ad, uzun repo adı, büyük sayılar: kartın sığma denemesi
    return {
      ...w,
      user: { ...w.user, name: 'Bartholomew Montgomery-Fitzgerald', login: 'a-very-long-github-username-here' },
      totals: { ...w.totals, commits: 15210, prs: 991, starsEarned: 993680 },
      topRepos: [{ ...w.topRepos[0], name: 'eslint-plugin-unicorn' }, ...w.topRepos.slice(1)],
      languages: [{ ...w.languages[0], name: 'Jupyter Notebook' }, ...w.languages.slice(1)],
    };
  }
  if (mock === 'nohours') return { ...w, commitsSampled: true, byHour: null, messages: null };
  if (mock === 'empty') {
    return {
      ...w,
      user: { ...w.user, name: null },
      totals: { commits: 0, prs: 0, issues: 0, starsEarned: 0, reposCreated: 0 },
      calendar: w.calendar.map((d) => ({ ...d, count: 0 })),
      byHour: null, messages: null, byWeekday: Array(7).fill(0), byMonth: Array(12).fill(0),
      streak: { longest: 0, start: null, end: null }, busiestDay: null, languages: [], topRepos: [],
      persona: { id: 'ghost', title: 'Ghost', tagline: 'You were here. The commit log just cannot prove it.', reasons: [] },
    };
  }
  return w;
}
