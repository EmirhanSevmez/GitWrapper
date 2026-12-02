import { useState } from 'react';
import { mockWrapped } from '../contract.js';
import SummaryCard from './SummaryCard.jsx';
import { useNow } from './hooks.js';

const EXAMPLES = ['torvalds', 'gaearon', 'sindresorhus'];

const WAIT = [
  'Running git blame on your year',
  'Counting the commits that just say "fix"',
  'Checking who pushed on a Friday',
  'Reading commit messages you forgot you wrote',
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
      <p className="sub">Enter a GitHub username and see the year in commits, streaks, languages and questionable commit messages.</p>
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
  const joke = WAIT[Math.floor(done) % WAIT.length];
  const ratio = total ? Math.min(1, done / total) : 0;
  return (
    <main className="screen center" aria-busy="true">
      <div className="spinner" aria-hidden="true" />
      <h2>Loading {user}&apos;s year</h2>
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
  NOT_FOUND: ['No such user', 'GitHub has no account with that username. Typos happen, check the spelling.'],
  INVALID_USERNAME: ['Invalid username', 'GitHub usernames contain only letters, numbers and single hyphens.'],
  NETWORK: ['Could not load the data', 'The server or GitHub did not respond. Check your connection and try again.'],
  RATE_LIMIT: ['GitHub asked us to slow down', 'This site has used up its GitHub request limit for now. Try again in a few minutes.'],
};

export function Failure({ error, onRetry, onBack }) {
  const [title, text] = COPY[error.code] || ['Something went wrong', 'Unexpected error. Try again.'];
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
