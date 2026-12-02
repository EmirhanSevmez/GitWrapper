import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/wrapped.js';
import { validateWrapped } from './validate.js';

const FAKE_TOKEN = 'fake-token-for-tests';
const day = (date, n) => ({ date, contributionCount: n });
const repo = (name, commits, over = {}) => ({
  contributions: { totalCount: commits },
  repository: { name, nameWithOwner: 'bob/' + name, url: 'https://github.com/bob/' + name, stargazerCount: 3, isPrivate: false, primaryLanguage: { name: 'Go', color: '#00ADD8' }, ...over },
});
const user = {
  login: 'Bob', name: null, avatarUrl: 'https://x/a.png', createdAt: '2020-01-01T00:00:00Z',
  followers: { totalCount: 4 }, publicRepos: { totalCount: 6 },
  repositories: { nodes: [{ stargazerCount: 10, createdAt: '2026-02-01T00:00:00Z' }, { stargazerCount: 5, createdAt: '2020-02-01T00:00:00Z' }] },
  contributionsCollection: {
    totalCommitContributions: 9, restrictedContributionsCount: 4, totalPullRequestContributions: 2, totalIssueContributions: 1,
    contributionCalendar: { weeks: [{ contributionDays: [day('2026-05-01', 2), day('2026-05-02', 3), day('2026-05-03', 1), day('2026-05-10', 4)] }] },
    commitContributionsByRepository: [
      repo('small', 2),
      repo('big', 6),
      repo('secret', 99, { isPrivate: true, name: 'secret', nameWithOwner: 'bob/secret' }),
      repo('rust', 1, { primaryLanguage: { name: 'Rust', color: null } }),
    ],
  },
};

const graphql = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });

/** Sahte req/res (düz Node biçimi). */
async function call(url, { method = 'GET', fetchImpl, token = FAKE_TOKEN } = {}) {
  const seen = [];
  globalThis.fetch = async (u, init) => { seen.push({ u, init }); return fetchImpl(u, init); };
  if (token) process.env.GITHUB_TOKEN = token; else delete process.env.GITHUB_TOKEN;
  const res = { headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b; } };
  await handler({ method, url }, res);
  return { status: res.statusCode, headers: res.headers, json: JSON.parse(res.body), raw: res.body, seen };
}

test('valid request: one GraphQL call, contract fields, cache header', async () => {
  const r = await call('/api/wrapped?u=bob&year=2026', { fetchImpl: () => graphql({ data: { user } }) });
  assert.equal(r.status, 200);
  assert.equal(r.seen.length, 1);
  assert.equal(r.seen[0].u, 'https://api.github.com/graphql');
  const sent = JSON.parse(r.seen[0].init.body);
  assert.deepEqual(sent.variables, { login: 'bob', from: '2026-01-01T00:00:00Z', to: '2026-12-31T23:59:59Z' });
  assert.ok(!sent.query.includes('bob'), 'kullanıcı girdisi sorgu metnine gömülmemeli');
  assert.equal(r.headers['cache-control'], 'public, s-maxage=86400, stale-while-revalidate=604800');

  const w = r.json;
  assert.deepEqual(validateWrapped(w, 2026), []);
  assert.equal(w.year, 2026);
  assert.deepEqual(w.user, { login: 'Bob', name: null, avatarUrl: 'https://x/a.png', createdAt: '2020-01-01T00:00:00Z', followers: 4, publicRepos: 6 });
  assert.deepEqual(w.totals, { commits: 13, prs: 2, issues: 1, starsEarned: 15, reposCreated: 1 });
  assert.equal(w.commitsSampled, false);
  assert.equal(w.calendar.length, 365);
  assert.deepEqual(w.calendar[0], { date: '2026-01-01', count: 0 });
  assert.deepEqual(w.calendar.find((d) => d.date === '2026-05-02'), { date: '2026-05-02', count: 3 });
  assert.equal(w.byHour, null);
  assert.equal(w.messages, null);
  // 2026-05-01 Cuma(5), 05-02 Cmt(6), 05-03 Paz(0), 05-10 Paz(0)
  assert.deepEqual(w.byWeekday, [5, 0, 0, 0, 0, 2, 3]);
  assert.deepEqual(w.byMonth, [0, 0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(w.streak, { longest: 3, start: '2026-05-01', end: '2026-05-03' });
  assert.deepEqual(w.busiestDay, { date: '2026-05-10', count: 4 });
  assert.deepEqual(w.languages.map((l) => [l.name, l.color, l.share]), [['Go', '#00ADD8', 8 / 9], ['Rust', '#8b949e', 1 / 9]]);
  assert.deepEqual(w.topRepos.map((t) => [t.name, t.fullName, t.commits, t.stars, t.language]), [['big', 'bob/big', 6, 3, 'Go'], ['small', 'bob/small', 2, 3, 'Go'], ['rust', 'bob/rust', 1, 3, 'Rust']]);
  assert.equal(w.topRepos[0].url, 'https://github.com/bob/big');
  assert.ok(w.persona.id && w.persona.title && w.persona.tagline && w.persona.reasons.length >= 2);
});

test('private repositories never appear in the output', async () => {
  const r = await call('/api/wrapped?u=bob&year=2026', { fetchImpl: () => graphql({ data: { user } }) });
  assert.ok(!r.raw.includes('secret'));
});

test('no token: 500 NETWORK and the body never mentions the token', async () => {
  const r = await call('/api/wrapped?u=bob&year=2026', { token: null, fetchImpl: () => assert.fail('GitHub çağrılmamalı') });
  assert.equal(r.status, 500);
  assert.deepEqual(r.json, { code: 'NETWORK', message: 'Server is not configured' });
  assert.ok(!r.raw.includes('GITHUB_TOKEN') && !r.raw.includes(FAKE_TOKEN));
  assert.equal(r.headers['cache-control'], 'no-store');
});

test('invalid username or year: 400, GitHub is not called', async () => {
  const bad = ['u=-a&year=2026', 'u=a--b&year=2026', 'year=2026', 'u=bob', 'u=bob&year=2007', 'u=bob&year=abc', 'u=bob&year=2026.5', `u=bob&year=${new Date().getUTCFullYear() + 1}`, 'u=%2E%2E%2Fetc&year=2026'];
  for (const q of bad) {
    const r = await call('/api/wrapped?' + q, { fetchImpl: () => assert.fail('GitHub çağrılmamalı') });
    assert.equal(r.status, 400, q);
    assert.equal(r.json.code, 'INVALID_USERNAME', q);
    assert.equal(r.headers['cache-control'], 'no-store');
  }
});

test('only GET is allowed', async () => {
  const r = await call('/api/wrapped?u=bob&year=2026', { method: 'POST', fetchImpl: () => assert.fail('GitHub çağrılmamalı') });
  assert.equal(r.status, 405);
});

test('unknown user: 404 NOT_FOUND', async () => {
  const r = await call('/api/wrapped?u=nobody&year=2026', { fetchImpl: () => graphql({ data: { user: null }, errors: [{ type: 'NOT_FOUND', message: 'Could not resolve to a User' }] }) });
  assert.equal(r.status, 404);
  assert.equal(r.json.code, 'NOT_FOUND');
  assert.equal(r.headers['cache-control'], 'no-store');
});

test('GitHub 403 / 401 / 429 / GraphQL RATE_LIMITED: 503 RATE_LIMIT with resetAt, raw body not forwarded', async () => {
  const cases = [
    () => graphql({ message: 'API rate limit exceeded for secret-detail' }, 403, { 'x-ratelimit-reset': '2000000000' }),
    () => graphql({ message: 'Bad credentials' }, 401),
    () => graphql({ message: 'slow down' }, 429),
    () => graphql({ errors: [{ type: 'RATE_LIMITED', message: 'secret-detail' }] }, 200, { 'x-ratelimit-reset': '2000000000' }),
  ];
  for (const fetchImpl of cases) {
    const r = await call('/api/wrapped?u=bob&year=2026', { fetchImpl });
    assert.equal(r.status, 503);
    assert.equal(r.json.code, 'RATE_LIMIT');
    assert.ok(!Number.isNaN(Date.parse(r.json.resetAt)));
    assert.ok(!r.raw.includes('secret-detail'));
    assert.equal(r.headers['cache-control'], 'no-store');
  }
  const r = await call('/api/wrapped?u=bob&year=2026', { fetchImpl: () => graphql({}, 403, { 'x-ratelimit-reset': '2000000000' }) });
  assert.equal(r.json.resetAt, new Date(2000000000 * 1000).toISOString());
});

test('other GitHub failures: 502 NETWORK', async () => {
  for (const fetchImpl of [() => graphql({}, 500), () => { throw new Error('boom'); }, () => new Response('<html>', { status: 200 }), () => graphql({ data: { user: null }, errors: [{ type: 'OTHER' }] })]) {
    const r = await call('/api/wrapped?u=bob&year=2026', { fetchImpl });
    assert.equal(r.status, 502);
    assert.equal(r.json.code, 'NETWORK');
  }
});
