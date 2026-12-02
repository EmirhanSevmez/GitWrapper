import { useEffect, useState, useSyncExternalStore } from 'react';

const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const subscribe = (cb) => {
  mq?.addEventListener('change', cb);
  return () => mq?.removeEventListener('change', cb);
};
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => !!mq?.matches, () => false);

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useCountUp(target, reduced, ms = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (reduced) return;
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / ms, 1);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced, ms]);
  return reduced ? target : v;
}
