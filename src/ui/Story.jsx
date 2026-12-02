import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../i18n/index.js';
import Backdrop from './Backdrop.jsx';
import { deckFor } from './deck.js';
import { useReducedMotion } from './hooks.js';

const INTERACTIVE = 'a,button,input,select,textarea,details';
const dev = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null; // yalnızca geliştirmede: ?slide=N&paused=1 (ekran görüntüsü için)

export default function Story({ wrapped, onExit, onRefresh }) {
  const t = useT();
  const SLIDES = useMemo(() => deckFor(wrapped), [wrapped]);
  const LAST = SLIDES.length - 1;
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(Math.min(LAST, Number(dev?.get('slide')) || 0));
  const [paused, setPaused] = useState(!!dev?.has('paused'));
  const fill = useRef(null);
  const elapsed = useRef(0);
  const hold = useRef({ timer: 0, held: false });
  const cardRef = useRef(null);
  const storyRef = useRef(null);
  const [answers, setAnswers] = useState({}); // tahmin oyunu: { slaytId: seçilen şık }

  const quiz = useMemo(() => SLIDES[index].quiz?.(wrapped, t), [SLIDES, index, wrapped, t]);
  const score = useMemo(() => {
    const done = SLIDES.filter((s) => s.quiz && answers[s.id] != null);
    return { total: done.length, right: done.filter((s) => s.quiz(wrapped, t).answer === answers[s.id]).length };
  }, [SLIDES, answers, wrapped, t]);
  // Cevaptan sonra kısa bir bekleme, sonra ilerle; kullanıcı o arada kendi geçtiyse dokunma.
  const pick = (i) => {
    const at = index;
    setAnswers((a) => ({ ...a, [SLIDES[at].id]: i }));
    setTimeout(() => setIndex((cur) => (cur === at ? Math.min(LAST, cur + 1) : cur)), 1400);
  };

  const go = useCallback((d) => setIndex((i) => Math.min(LAST, Math.max(0, i + d))), [LAST]);

  useEffect(() => {
    elapsed.current = 0;
    if (fill.current) fill.current.style.transform = `scaleX(${index === LAST ? 1 : 0})`;
  }, [index, LAST]);

  useEffect(() => {
    const dur = SLIDES[index].ms;
    if (paused || reduced || !dur) return;
    let raf, prev = performance.now();
    const tick = (t) => {
      elapsed.current += t - prev;
      prev = t;
      const p = Math.min(elapsed.current / dur, 1);
      if (fill.current) fill.current.style.transform = `scaleX(${p})`;
      if (p >= 1) go(1);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, paused, reduced, go, SLIDES]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.(INTERACTIVE) && e.key === ' ') return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === 'Escape') onExit();
    };
    const onVis = () => document.hidden && setPaused(true);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); };
  }, [go, onExit]);

  const down = (e) => {
    if (e.target.closest(INTERACTIVE)) return;
    const h = hold.current;
    h.held = false;
    h.timer = setTimeout(() => { h.held = true; setPaused(true); }, 220);
  };
  const up = (e) => {
    const h = hold.current;
    clearTimeout(h.timer);
    if (h.held) { h.held = false; setPaused(false); return; }
    if (e.type !== 'pointerup' || e.target.closest(INTERACTIVE)) return;
    const r = e.currentTarget.getBoundingClientRect();
    go(e.clientX - r.left < r.width / 3 ? -1 : 1);
  };

  // İmleç konumu CSS değişkenine yazılır (durum yok, yeniden çizim yok): arka plan kareleri imlecin yakınında parlar.
  const glow = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  const { C, tone } = SLIDES[index];
  return (
    <div className="story-wrap">
      <button className="nav" onClick={() => go(-1)} aria-disabled={index === 0} aria-label={t.story.prev}>‹</button>
      <section className="stage" data-tone={tone} style={{ '--gx': `${15 + ((index * 37) % 70)}%` }} onPointerMove={glow} aria-roledescription="carousel" aria-label={t.story.aria(wrapped.user.login, wrapped.year)}>
        <Backdrop slideId={SLIDES[index].id} w={wrapped} />
        <header className="top">
          <ol className="progress" aria-hidden="true">
            {SLIDES.map((s, i) => (
              <li key={s.id} className={i < index ? 'full' : ''}>{i === index && <span ref={fill} />}</li>
            ))}
          </ol>
          <div className="top-row">
            <span className="who">@{wrapped.user.login}</span>
            <span className="count" aria-live="polite">{t.story.slide(index + 1, SLIDES.length, t.titles[SLIDES[index].id])}</span>
            {!reduced && SLIDES[index].ms > 0 && (
              <button className="icon" onClick={() => setPaused((p) => !p)} aria-label={paused ? t.story.resume : t.story.pause}>{paused ? '▶' : '❚❚'}</button>
            )}
            <button className="icon" onClick={onExit} aria-label={t.story.close}>✕</button>
          </div>
        </header>
        <div className="slide" key={index} role="group" aria-roledescription="slide" aria-label={t.titles[SLIDES[index].id]} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
          <C w={wrapped} reduced={reduced} cardRef={cardRef} storyRef={storyRef} onRefresh={onRefresh} quiz={quiz} picked={answers[SLIDES[index].id]} onPick={pick} score={score} />
        </div>
      </section>
      <button className="nav" onClick={() => go(1)} aria-disabled={index === LAST} aria-label={t.story.next}>›</button>
    </div>
  );
}
