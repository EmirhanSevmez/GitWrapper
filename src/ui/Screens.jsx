import { useState } from 'react';
import { mockWrapped } from '../contract.js';
import SummaryCard from './SummaryCard.jsx';
import { useNow } from './hooks.js';

const EXAMPLES = ['torvalds', 'gaearon', 'sindresorhus'];

const WAIT = [
  'Teaching the hamsters to count commits',
  'Asking git who broke main',
  'Counting semicolons you did not need',
  'Judging your commit messages (gently)',
  'Rebasing the universe',
];

export function HowCalculated() {
  return (
    <details>
      <summary>How is this calculated?</summary>
      <ul>
        <li>Data comes from GitHub and covers public contributions only. Private work is not counted.</li>
        <li>Totals, the calendar, streaks and weekdays use GitHub&apos;s contribution calendar (commits, pull requests and issues).</li>
        <li>Commit hours and messages come from a sample: up to 500 commits from your five most-committed repositories. If GitHub&apos;s search limit is hit, those slides are left out.</li>
        <li>Stars are the all-time total on your own repositories, not stars earned this year.</li>
        <li>Results are cached for up to 24 hours. Nothing is stored beyond that cache.</li>
      </ul>
    </details>
  );
}

export function Home({ initialUser, initialYear, years, onSubmit }) {
  const [user, setUser] = useState(initialUser);
  const [year, setYear] = useState(initialYear);
  const clean = user.trim().replace(/^@/, '');
  return (
    <main className="screen home">
      <div className="col">
      <p className="eyebrow">GitWrapped</p>
      <h1>Your GitHub year,<br />told like a story.</h1>
      <p className="sub">Type a username. Get slides. No login, no token, no judgment (some judgment).</p>
      <form onSubmit={(e) => { e.preventDefault(); if (clean) onSubmit(clean, year); }}>
        <label htmlFor="u">GitHub username</label>
        <div className="field">
          <span aria-hidden="true">@</span>
          <input id="u" value={user} onChange={(e) => setUser(e.target.value)} placeholder="octocat" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck="false" maxLength={39} autoFocus />
        </div>
        <label htmlFor="y">Year</label>
        <select id="y" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <button className="primary" type="submit" disabled={!clean}>Show my year</button>
      </form>
      <p className="hint examples">Or try{EXAMPLES.map((n) => <button type="button" className="chip" key={n} onClick={() => onSubmit(n, year)}>@{n}</button>)}</p>
      <HowCalculated />
      <p className="hint"><a href="https://github.com/EmirhanSevmez/GitWrapper" target="_blank" rel="noopener noreferrer">Open source on GitHub</a></p>
      </div>
      <div className="preview" aria-hidden="true">
        <SummaryCard w={mockWrapped} />
        <p className="hint">Sample card</p>
      </div>
    </main>
  );
}

export function Loading({ progress, user, onCancel }) {
  const { step, done, total } = progress;
  const ratio = total ? Math.min(1, done / total) : 0;
  const joke = WAIT[Math.floor(done) % WAIT.length];
  return (
    <main className="screen center" aria-busy="true">
      <div className="spinner" aria-hidden="true" />
      <h2>Digging through {user}&apos;s commits</h2>
      <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} aria-label="Loading progress">
        <span style={{ width: `${Math.max(6, ratio * 100)}%` }} />
      </div>
      <p className="sub" aria-live="polite">{step || 'Warming up'}</p>
      <p className="hint">{joke}.</p>
      <button type="button" className="ghost" onClick={onCancel}>Cancel</button>
    </main>
  );
}

const COPY = {
  NOT_FOUND: ['Ghost user', 'GitHub has never heard of that username. Check the spelling and try again.'],
  INVALID_USERNAME: ['That is not a username', 'GitHub usernames use letters, numbers and single hyphens only.'],
  NETWORK: ['The internet blinked', 'We could not reach the server or GitHub. Check your connection and retry.'],
  RATE_LIMIT: ['Too many people are unwrapping right now', 'The shared GitHub quota is used up for the moment. Please try again in a little while.'],
};

export function Failure({ error, onRetry, onBack }) {
  const [title, text] = COPY[error.code] || ['Something broke', 'Unexpected error. Please try again.'];
  const now = useNow();
  const left = error.resetAt ? Math.max(0, Math.ceil((error.resetAt.getTime() - now) / 1000)) : 0;
  return (
    <main className="screen center" role="alert">
      <h2>{title}</h2>
      <p className="sub">{text}</p>
      {left > 0 && <p className="big-num" aria-live="off">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>}
      <div className="row">
        {error.code !== 'NOT_FOUND' && error.code !== 'INVALID_USERNAME' && <button className="primary" onClick={onRetry} disabled={left > 0}>Try again</button>}
        <button className="ghost" onClick={onBack}>Change username</button>
      </div>
    </main>
  );
}
