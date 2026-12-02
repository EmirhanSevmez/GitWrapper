import { useSyncExternalStore } from 'react';
import en from './en.js';
import tr from './tr.js';

// Dil seçimi: ?lang=tr|en > kayıtlı seçim > tarayıcı dili. Tarayıcı dışında (testler) hep İngilizce.
const DICT = { en, tr };
const browser = typeof document !== 'undefined';

function detect() {
  if (!browser) return 'en';
  const q = new URLSearchParams(location.search).get('lang');
  if (DICT[q]) return q;
  try {
    const saved = localStorage.getItem('lang');
    if (DICT[saved]) return saved;
  } catch { /* depolama yok */ }
  return navigator.language?.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

let lang = detect();
const subs = new Set();
const apply = () => {
  if (!browser) return;
  document.documentElement.lang = lang;
  document.title = DICT[lang].docTitle;
};
apply();

/** Geçerli dilin sözlüğü (bileşen dışı kullanım için). */
export const L = () => DICT[lang];

export function setLang(next) {
  if (!DICT[next] || next === lang) return;
  lang = next;
  try { localStorage.setItem('lang', next); } catch { /* depolama yok */ }
  apply();
  subs.forEach((f) => f());
}

const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
/** Bileşenlerde: const t = useT(); dil değişince yeniden çizer. */
export const useT = () => DICT[useSyncExternalStore(subscribe, () => lang, () => 'en')];
