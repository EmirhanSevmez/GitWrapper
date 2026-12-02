import { getWrapped } from '../data/index.js';

/** Tarayıcı önbelleğindeki (localStorage) bu kullanıcı+yıl kaydını siler. Anahtar biçimi src/data/index.js'teki `wrapped:v3:{yıl}:{login}`. */
export function forget(login, year) {
  try {
    const tail = `:${year}:${login.toLowerCase()}`;
    Object.keys(localStorage).filter((k) => k.startsWith('wrapped:') && k.endsWith(tail)).forEach((k) => localStorage.removeItem(k));
  } catch { /* depolama yok: önbellek de yok */ }
}

/** mock yalnızca geliştirmede: false | '1' | 'nohours' | 'empty' | 'notfound' | 'ratelimit' | 'network' */
export async function loadWrapped(username, year, onProgress, mock) {
  if (import.meta.env.DEV && mock) return (await import('./mock.js')).mockLoad(username, year, onProgress, mock);
  return getWrapped(username, year, onProgress);
}
