import { useState } from 'react';
import { mockWrapped } from '../contract.js';
import { setLang, useT } from '../i18n/index.js';
import SummaryCard from './SummaryCard.jsx';
import { useNow } from './hooks.js';

const EXAMPLES = ['torvalds', 'gaearon', 'sindresorhus'];

/** Öteki dile geçiş (ana sayfa, yükleme ve hata ekranlarında). */
export function LangSwitch() {
  const t = useT();
  return <button type="button" className="chip lang" lang={t.id === 'tr' ? 'en' : 'tr'} onClick={() => setLang(t.id === 'tr' ? 'en' : 'tr')}>{t.other}</button>;
}

export function HowCalculated() {
  const t = useT();
  return (
    <details>
      <summary>{t.how.q}</summary>
      <ul>{t.how.items.map((x) => <li key={x}>{x}</li>)}</ul>
    </details>
  );
}

export function Home({ initialUser, initialYear, years, onSubmit }) {
  const t = useT();
  const [user, setUser] = useState(initialUser);
  const [year, setYear] = useState(initialYear);
  const clean = user.trim().replace(/^@/, '');
  return (
    <main className="screen home">
      <div className="col">
      <p className="eyebrow">GitWrapped</p>
      <h1>{t.home.h1[0]}<br />{t.home.h1[1]}</h1>
      <p className="sub">{t.home.sub}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (clean) onSubmit(clean, year); }}>
        <label htmlFor="u">{t.home.user}</label>
        <div className="field">
          <span aria-hidden="true">@</span>
          <input id="u" value={user} onChange={(e) => setUser(e.target.value)} placeholder="octocat" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false" maxLength={39} autoFocus />
        </div>
        <label htmlFor="y">{t.home.year}</label>
        <select id="y" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <button className="primary" type="submit" disabled={!clean}>{t.home.go}</button>
      </form>
      <p className="hint examples">{t.home.tryIt}{EXAMPLES.map((n) => <button type="button" className="chip" key={n} onClick={() => onSubmit(n, year)}>@{n}</button>)}</p>
      <HowCalculated />
      <p className="hint"><a href="https://github.com/EmirhanSevmez/GitWrapper" target="_blank" rel="noopener noreferrer">{t.home.source}</a></p>
      </div>
      <div className="preview" aria-hidden="true">
        <SummaryCard w={mockWrapped} />
        <p className="hint">{t.home.sample}</p>
      </div>
    </main>
  );
}

export function Loading({ progress, user, onCancel }) {
  const t = useT();
  const { step, done, total } = progress;
  const joke = t.loading.wait[Math.floor(done) % t.loading.wait.length];
  const ratio = total ? Math.min(1, done / total) : 0;
  return (
    <main className="screen center" aria-busy="true">
      <div className="spinner" aria-hidden="true" />
      <h2>{t.loading.title(user)}</h2>
      <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} aria-label={t.loading.aria}>
        <span style={{ width: `${Math.max(6, ratio * 100)}%` }} />
      </div>
      <p className="sub" aria-live="polite">{step ? t.loading.steps[step] ?? step : t.loading.warm}</p>
      <p className="hint">{joke}.</p>
      <button type="button" className="ghost" onClick={onCancel}>{t.loading.cancel}</button>
    </main>
  );
}

export function Failure({ error, onRetry, onBack }) {
  const t = useT();
  const [title, text] = Array.isArray(t.errors[error.code]) ? t.errors[error.code] : t.errors.other;
  const now = useNow();
  const left = error.resetAt ? Math.max(0, Math.ceil((error.resetAt.getTime() - now) / 1000)) : 0;
  return (
    <main className="screen center" role="alert">
      <h2>{title}</h2>
      <p className="sub">{text}</p>
      {left > 0 && <p className="big-num" aria-live="off">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>}
      <div className="row">
        {error.code !== 'NOT_FOUND' && error.code !== 'INVALID_USERNAME' && <button className="primary" onClick={onRetry} disabled={left > 0}>{t.errors.retry}</button>}
        <button className="ghost" onClick={onBack}>{t.errors.change}</button>
      </div>
    </main>
  );
}
