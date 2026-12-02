import { WrappedError } from '../contract.js';
import { analyzeCommits } from '../engine/analyze.js';
import { pickPersona } from '../engine/persona.js';
import { isValidUsername, searchCommits } from './github.js';

export { WrappedError };
const TTL = 24 * 3600 * 1000;
const CODES = ['NOT_FOUND', 'RATE_LIMIT', 'NETWORK', 'INVALID_USERNAME'];
const store = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

function readCache(key) {
  try {
    const hit = JSON.parse(store()?.getItem(key));
    const d = hit?.data;
    const ok = typeof d?.year === 'number' && typeof d.user?.login === 'string' && Array.isArray(d.calendar);
    return ok && Date.now() - hit.t < TTL ? d : null;
  } catch { return null; }
}
function writeCache(key, data) {
  try { store()?.setItem(key, JSON.stringify({ t: Date.now(), data })); } catch { /* dolu/yok: sessizce geç */ }
}

async function fetchCore(username, year) {
  let res;
  try {
    res = await fetch(`/api/wrapped?u=${encodeURIComponent(username)}&year=${year}`);
  } catch (e) {
    throw new WrappedError('NETWORK', 'Could not reach the server: ' + e.message);
  }
  let body;
  try { body = await res.json(); } catch { throw new WrappedError('NETWORK', 'The server sent an unreadable response'); }
  if (!res.ok) {
    throw new WrappedError(CODES.includes(body?.code) ? body.code : 'NETWORK', body?.message || `Server answered ${res.status}`, body?.resetAt ? new Date(body.resetAt) : null);
  }
  return body;
}

export async function getWrapped(username, year, onProgress = () => {}) {
  if (!isValidUsername(username)) throw new WrappedError('INVALID_USERNAME', 'That does not look like a GitHub username');
  const key = `wrapped:v2:${year}:${username.toLowerCase()}`;
  const cached = readCache(key);
  if (cached) return cached;

  const step = (done, text) => onProgress({ step: text, done, total: 3 });
  step(0, 'Reading your GitHub year');
  const wrapped = await fetchCore(username, year);

  step(1, 'Collecting commit times');
  const found = await searchCommits(username, year, wrapped.topRepos.map((r) => r.fullName));
  if (found.items.length) {
    Object.assign(wrapped, analyzeCommits(found.items, year));
    wrapped.commitsSampled = found.total > found.items.length;
    wrapped.persona = pickPersona(wrapped);
  }
  // Arama başarısızsa önbelleğe yazma: sonraki denemede saatler yeniden denensin.
  if (!found.failed) writeCache(key, wrapped);
  step(3, 'Done');
  return wrapped;
}
