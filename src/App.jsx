import { useCallback, useEffect, useRef, useState } from 'react';
import { Failure, Home, LangSwitch, Loading } from './ui/Screens.jsx';
import Story from './ui/Story.jsx';
import { forget, loadWrapped } from './ui/load.js';

const NOW = new Date();
const THIS_YEAR = NOW.getFullYear();
// Ocakta içinde bulunulan yıl neredeyse boş olur: varsayılan bir önceki yıl.
const DEFAULT_YEAR = NOW.getMonth() === 0 ? THIS_YEAR - 1 : THIS_YEAR;

// Bağlantı ?u=kullanici&year=2026 ile açılır (yalnızca arama dizesi okunur/yazılır).
const params = new URLSearchParams(window.location.search);
const mock = import.meta.env.DEV && (params.get('mock') || false); // yalnızca geliştirmede
const urlUser = params.get('u') || '';
const urlYear = Number(params.get('year'));
const validYear = Number.isInteger(urlYear) && urlYear >= 2008 && urlYear <= THIS_YEAR;
const startYear = validYear ? urlYear : DEFAULT_YEAR;
const YEARS = [...new Set([...Array.from({ length: 6 }, (_, i) => THIS_YEAR - i), startYear])].sort((a, b) => b - a);

function writeUrl(user, year) {
  const q = new URLSearchParams(window.location.search);
  if (user) { q.set('u', user); q.set('year', String(year)); } else { q.delete('u'); q.delete('year'); }
  const s = q.toString();
  window.history.replaceState(null, '', window.location.pathname + (s ? `?${s}` : ''));
}

if (params.has('year') && !validYear) writeUrl(urlUser, startYear); // geçersiz yılı adres çubuğunda da düzelt

export default function App() {
  const [view, setView] = useState(urlUser ? 'loading' : 'home');
  const [query, setQuery] = useState({ user: urlUser, year: startYear });
  const [progress, setProgress] = useState({ step: '', done: 0, total: 0 });
  const [wrapped, setWrapped] = useState(null);
  const [error, setError] = useState(null);
  const run = useRef(0);

  const fetchIt = useCallback(async (user, year) => {
    const id = ++run.current;
    try {
      const w = await loadWrapped(user, year, (p) => run.current === id && setProgress(p), mock);
      if (run.current !== id) return;
      setWrapped(w);
      setView('story');
    } catch (e) {
      if (run.current !== id) return;
      setError({ code: e.code || 'NETWORK', resetAt: e.resetAt || null });
      setView('error');
    }
  }, []);

  const start = useCallback((user, year) => {
    setQuery({ user, year });
    setProgress({ step: '', done: 0, total: 0 });
    setView('loading');
    writeUrl(user, year);
    return fetchIt(user, year);
  }, [fetchIt]);

  // setTimeout: StrictMode'un geliştirmedeki ilk (hemen temizlenen) çalıştırması istek atmaz.
  useEffect(() => {
    if (!urlUser) return;
    const t = setTimeout(() => fetchIt(urlUser, startYear), 0);
    return () => clearTimeout(t);
  }, [fetchIt]);

  const back = useCallback(() => { run.current++; writeUrl('', 0); setView('home'); }, []);

  const refresh = useCallback(() => { forget(wrapped.user.login, wrapped.year); start(wrapped.user.login, wrapped.year); }, [wrapped, start]);

  return (
    <>
      {view !== 'story' && <LangSwitch />}
      {view === 'home' && <Home initialUser={query.user} initialYear={query.year} years={YEARS} onSubmit={start} />}
      {view === 'loading' && <Loading progress={progress} user={query.user} onCancel={back} />}
      {view === 'error' && <Failure error={error} onRetry={() => start(query.user, query.year)} onBack={back} />}
      {view === 'story' && <Story wrapped={wrapped} onExit={back} onRefresh={refresh} />}
    </>
  );
}
