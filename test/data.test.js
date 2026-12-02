import test from 'node:test';
import assert from 'node:assert/strict';
import { getWrapped, WrappedError } from '../src/data/index.js';
import { summarize } from '../src/engine/summarize.js';
import { validateWrapped } from './validate.js';

// Sunucunun üreteceği çekirdek veri: haftanın günleri gerçek, saat/mesaj yok.
const core = summarize({
  login: 'bob', name: null, avatarUrl: 'u', createdAt: '2020-01-01T00:00:00Z', followers: { totalCount: 1 }, publicRepos: { totalCount: 1 },
  repositories: { nodes: [] },
  contributionsCollection: { totalCommitContributions: 3, totalPullRequestContributions: 0, totalIssueContributions: 0, contributionCalendar: { weeks: [] }, commitContributionsByRepository: [{ contributions: { totalCount: 3 }, repository: { name: 'app', nameWithOwner: 'bob/app', url: 'u', stargazerCount: 0, isPrivate: false, primaryLanguage: null } }] },
}, 2026);
const commit = (sha, date) => ({ sha, commit: { author: { date }, message: 'init' } });

/** URL'ye göre yanıt veren sahte fetch; çağrıları kaydeder. */
function mock({ api = () => new Response(JSON.stringify(core)), search }) {
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return String(url).startsWith('/api/wrapped') ? api(String(url)) : search(String(url));
  };
  return calls;
}
const searchOk = () => new Response(JSON.stringify({ total_count: 2, incomplete_results: false, items: [commit('a', '2026-01-05T08:00:00+03:00'), commit('b', '2026-01-06T22:00:00Z')] }));

test('getWrapped: API ok + search ok -> byHour and messages filled', async () => {
  const calls = mock({ search: searchOk });
  const w = await getWrapped('bob', 2026);
  assert.equal(calls[0], '/api/wrapped?u=bob&year=2026');
  assert.deepEqual(validateWrapped(w, 2026), []);
  assert.equal(w.byHour[8], 1);
  assert.equal(w.byHour[22], 1);
  assert.deepEqual(w.messages.topWords, [{ word: 'init', count: 2 }]);
  assert.equal(w.commitsSampled, false);
});

test('getWrapped: API ok + search 403 -> no throw, no waiting, byHour null', async () => {
  const calls = mock({ search: () => new Response('{}', { status: 403 }) });
  const t = Date.now();
  const w = await getWrapped('bob', 2026);
  assert.ok(Date.now() - t < 1000);
  assert.equal(w.byHour, null);
  assert.equal(w.messages, null);
  assert.equal(calls.filter((u) => u.includes('/search/')).length, 1);
  assert.deepEqual(validateWrapped(w, 2026), []);
});

test('getWrapped: search network error -> no throw; partial pages are kept and sampled flag set', async () => {
  let n = 0;
  mock({ search: () => { if (++n === 2) throw new Error('offline'); return new Response(JSON.stringify({ total_count: 500, incomplete_results: false, items: [commit('a', '2026-01-05T08:00:00Z')] })); } });
  const w = await getWrapped('bob', 2026);
  assert.equal(w.byHour[8], 1);
  assert.equal(w.commitsSampled, true);
});

test('getWrapped: search is limited to topRepos (repo: filter) and capped at 5 calls', async () => {
  const calls = mock({ search: (url) => new Response(JSON.stringify({ total_count: 900, items: [commit(url, '2026-01-05T08:00:00Z')] })) });
  const w = await getWrapped('bob', 2026);
  const search = calls.filter((u) => u.includes('/search/commits'));
  assert.equal(search.length, 5);
  assert.ok(search.every((u) => u.includes('author:bob') && u.includes('+repo:bob%2Fapp')));
  assert.equal(w.commitsSampled, true);
});

test('getWrapped: no topRepos -> no search, byHour/messages stay null', async () => {
  const empty = { ...core, topRepos: [] };
  const calls = mock({ api: () => new Response(JSON.stringify(empty)), search: searchOk });
  const w = await getWrapped('bob', 2026);
  assert.equal(calls.length, 1);
  assert.equal(w.byHour, null);
});

test('getWrapped: cache is used when well-formed and ignored when malformed', async () => {
  const mem = {};
  globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  try {
    const calls = mock({ search: searchOk });
    await getWrapped('bob', 2026);
    assert.equal(calls.length, 2);
    await getWrapped('Bob', 2026); // önbellekten
    assert.equal(calls.length, 2);
    const key = Object.keys(mem)[0];
    assert.ok(key.startsWith('wrapped:v3:'));
    mem[key] = JSON.stringify({ t: Date.now(), data: { year: '2026', user: {}, calendar: 1 } });
    await getWrapped('bob', 2026);
    assert.equal(calls.length, 4);
  } finally { delete globalThis.localStorage; }
});

test('getWrapped: server errors become WrappedError with code and resetAt', async () => {
  const reset = '2030-01-01T00:00:00.000Z';
  mock({ api: () => new Response(JSON.stringify({ code: 'RATE_LIMIT', message: 'x', resetAt: reset }), { status: 503 }), search: searchOk });
  await assert.rejects(getWrapped('bob', 2026), (e) => e instanceof WrappedError && e.code === 'RATE_LIMIT' && e.resetAt.toISOString() === reset);
  mock({ api: () => new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'x' }), { status: 404 }), search: searchOk });
  await assert.rejects(getWrapped('bob', 2026), (e) => e.code === 'NOT_FOUND');
  mock({ api: () => new Response('<html>', { status: 200 }), search: searchOk });
  await assert.rejects(getWrapped('bob', 2026), (e) => e.code === 'NETWORK');
  mock({ api: () => { throw new Error('offline'); }, search: searchOk });
  await assert.rejects(getWrapped('bob', 2026), (e) => e.code === 'NETWORK');
});

test('getWrapped: invalid username throws without any request', async () => {
  const calls = mock({ search: searchOk });
  await assert.rejects(getWrapped('a--b', 2026), (e) => e.code === 'INVALID_USERNAME');
  assert.equal(calls.length, 0);
});
