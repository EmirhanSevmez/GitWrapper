import { lazy, Suspense, useState } from 'react';
import { confessions, gapQuip, longestGap } from '../engine/jokes.js';
import Avatar from './Avatar.jsx';
import Bars from './Bars.jsx';
import { badgesFor } from '../engine/badges.js';
import Boundary from './Boundary.jsx';
import Confetti from './Confetti.jsx';
import Heatmap from './Heatmap.jsx';
import SummaryCard from './SummaryCard.jsx';
import { useCountUp } from './hooks.js';
import { HowCalculated } from './Screens.jsx';
import { MONTHS, WEEKDAYS, dayLabel, dayPart, fmt, hourLabel, isQuiet, pct, peak, sum } from './stats.js';

const ShareDock = lazy(() => import('../share/ShareDock.jsx'));

const Title = ({ children }) => <h2>{children}</h2>;
const Sample = ({ w }) => w.commitsSampled && <p className="foot">Based on a sample of your commits.</p>;

export function Opening({ w, reduced }) {
  const n = useCountUp(w.totals.commits, reduced);
  const sofar = w.year === new Date().getFullYear();
  if (isQuiet(w)) {
    return (
      <div className="body center-text">
        <Avatar user={w.user} size={104} />
        <p className="eyebrow">{w.year} wrapped</p>
        <h2>{w.user.name || w.user.login}</h2>
        <p className="lead">No public contributions in {w.year}{sofar ? ' so far' : ''}. Private work is not counted here, and a year off is allowed.</p>
      </div>
    );
  }
  const quip = w.totals.commits > 1000 ? ' Your keyboard would like a word.' : w.totals.commits < 100 ? ' Few, but they compiled. Probably.' : ' Not bad for someone with meetings.';
  return (
    <div className="body center-text">
      <Avatar user={w.user} size={104} />
      <p className="eyebrow">{w.year} wrapped{sofar ? ', so far' : ''}</p>
      <h2>{w.user.name || w.user.login}</h2>
      <p className="mega" aria-label={`${w.totals.commits} commits`}>{fmt(n)}</p>
      <p className="lead">commits {sofar ? 'so far this year' : 'this year'}.{quip}</p>
      <ul className="chips">
        <li><b>{fmt(w.totals.prs)}</b> pull requests</li>
        <li><b>{fmt(w.totals.issues)}</b> issues</li>
        <li><b>{fmt(w.totals.starsEarned)}</b> total stars</li>
        <li><b>{fmt(w.totals.reposCreated)}</b> new repos</li>
      </ul>
    </div>
  );
}

export function Calendar({ w }) {
  const m = peak(w.byMonth);
  const today = new Date().toISOString().slice(0, 10); // gelecek günler "boş gün" sayılmaz
  const past = w.calendar.filter((d) => d.date <= today);
  const active = past.filter((d) => d.count > 0).length;
  return (
    <div className="body">
      <Title>{active} days with contributions, {past.length - active} without.</Title>
      <Heatmap calendar={w.calendar} label={`Contribution heatmap for ${w.year}`} />
      <div className="split">
        <p className="lead">{MONTHS[m]} was your busiest month, with {fmt(w.byMonth[m])} contributions.</p>
        <Bars values={w.byMonth} labels={MONTHS.map((x) => x[0])} names={MONTHS} highlight={m} label="Contributions per month" />
      </div>
    </div>
  );
}

export function Hours({ w }) {
  const h = peak(w.byHour);
  const part = dayPart(w.byHour);
  const quip = { night: 'Your editor has never seen daylight.', morning: 'Before standup, apparently.', afternoon: 'Right after lunch, like clockwork.', evening: 'Dinner can wait, the build cannot.' }[part.id];
  return (
    <div className="body split">
      <div className="col">
        <Title>You committed most around {hourLabel(h)}.</Title>
        <p className="lead">{part.label} accounts for {part.share}% of your commits. {quip}</p>
      </div>
      <div className="col">
        <Bars values={w.byHour} labels={w.byHour.map((_, i) => String(i))} names={w.byHour.map((_, i) => hourLabel(i))} highlight={h} labelEvery={6} label="Commits per hour of day" />
        <Sample w={w} />
      </div>
    </div>
  );
}

export function Weekdays({ w }) {
  const d = peak(w.byWeekday);
  const weekend = pct(w.byWeekday[0] + w.byWeekday[6], sum(w.byWeekday));
  return (
    <div className="body split">
      <div className="col">
        <Title>You contributed most on {WEEKDAYS[d]}s.</Title>
        <p className="lead">{weekend}% of your contributions happened on weekends. {weekend > 30 ? 'So much for days off.' : 'Weekends stayed mostly weekend.'}</p>
      </div>
      <Bars values={w.byWeekday} labels={WEEKDAYS.map((x) => x.slice(0, 3))} names={WEEKDAYS} highlight={d} label="Contributions per weekday" />
    </div>
  );
}

export function Records({ w }) {
  const { busiestDay: b, streak: s } = w;
  const gap = longestGap(w.calendar);
  return (
    <div className="body split">
      <div className="col"><Title>Longest streak and busiest day.</Title></div>
      <div className="col">
      {s.longest > 0 && <div className="stat"><span className="mega sm">{s.longest}</span><p>day streak{s.start ? `, ${dayLabel(s.start)} to ${dayLabel(s.end)}` : ''}</p></div>}
      {b && <div className="stat"><span className="mega sm">{b.count}</span><p>contributions on {dayLabel(b.date)}, your busiest day</p></div>}
      {gap && gap.days >= 7 && <p className="sub">Longest break: {gap.days} days, {dayLabel(gap.start, 'short')} to {dayLabel(gap.end, 'short')}. {gapQuip(gap.days)}</p>}
      </div>
    </div>
  );
}

export function Languages({ w }) {
  const top = w.languages[0];
  return (
    <div className="body split">
      <div className="col">
        <Title>{top.name} was your top language.</Title>
        <div className="stack" role="img" aria-label="Language share">
          {w.languages.map((l) => <span key={l.name} style={{ width: `${l.share * 100}%`, background: l.color || '#888' }} />)}
        </div>
      </div>
      <ul className="list">
        {w.languages.map((l) => (
          <li key={l.name}><i style={{ background: l.color || '#888' }} aria-hidden="true" /><span>{l.name}</span><b>{Math.round(l.share * 100)}%</b></li>
        ))}
      </ul>
    </div>
  );
}

export function Repos({ w }) {
  return (
    <div className="body split">
      <div className="col">
        <Title>Your most active repositories.</Title>
        <p className="hint">Ranked by commits this year.</p>
      </div>
      <ol className="list repos">
        {w.topRepos.map((r, i) => (
          <li key={r.fullName}>
            <span className="rank" aria-hidden="true">{i + 1}</span>
            <a href={r.url} target="_blank" rel="noopener noreferrer"><span>{r.name}</span><small>{r.language || 'no language'}, {r.stars} stars</small></a>
            <b>{fmt(r.commits)}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Messages({ w }) {
  const { shortest, longest, topWords } = w.messages;
  return (
    <div className="body split">
      <div className="col">
      <Title>What you said to git.</Title>
      {topWords.length > 0 && (
        <p className="words" aria-label="Most used words">
          {topWords.slice(0, 6).map((t, i) => <span key={t.word} style={{ fontSize: `${Math.max(1, 2.1 - i * 0.28)}rem` }}>{t.word}<sup>{t.count}</sup></span>)}
        </p>
      )}
      {confessions(topWords).map((c) => <p className="sub" key={c}>{c}</p>)}
      </div>
      <div className="col">
      {shortest && <figure><figcaption>Shortest</figcaption><blockquote>{shortest}</blockquote></figure>}
      {longest && <figure><figcaption>Longest</figcaption><blockquote className="clip">{longest}</blockquote></figure>}
      <Sample w={w} />
      </div>
    </div>
  );
}

export function Quiz({ quiz, picked, onPick, reduced }) {
  const done = picked != null;
  const right = done && picked === quiz.answer;
  return (
    <div className="body center-text">
      <h2>{quiz.q}</h2>
      <div className="quiz" role="group" aria-label="Answers">
        {quiz.options.map((o, i) => (
          <button type="button" key={o} disabled={done} className={!done ? '' : i === quiz.answer ? 'right' : i === picked ? 'wrong' : ''} onClick={() => onPick(i)}>{o}</button>
        ))}
      </div>
      <p className="hint" aria-live="polite">{!done ? 'Pick one, or tap ahead to skip.' : right ? 'Correct. You do know yourself.' : `It was ${quiz.options[quiz.answer]}. The commit log does not lie.`}</p>
      {right && !reduced && <Confetti n={24} />}
    </div>
  );
}

export function Badges({ w, score }) {
  const all = badgesFor(w);
  return (
    <div className="body">
      <Title>{all.filter((b) => b.earned).length} of {all.length} badges unlocked.</Title>
      <ul className="badges">
        {all.map((b) => (
          <li key={b.id} className={b.earned ? 'on' : ''}>
            <span aria-hidden="true">{b.icon}</span><b>{b.name}</b><small>{b.desc}</small>
            <span className="count">{b.earned ? 'unlocked' : 'locked'}</span>
          </li>
        ))}
      </ul>
      {score.total > 0 && <p className="hint">You guessed {score.right} of {score.total} right. {score.right === score.total ? 'You know your own habits.' : 'Your commit log knows you better than you do.'}</p>}
    </div>
  );
}

export function Persona({ w, reduced }) {
  return (
    <div className="body center-text">
      <p className="eyebrow">Your developer persona</p>
      <h2 className="mega persona">{w.persona.title}</h2>
      <p className="lead">{w.persona.tagline}</p>
      {w.persona.reasons.length > 0 && <ul className="reasons">{w.persona.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
      {!reduced && <Confetti />}
    </div>
  );
}

export function Share({ w, cardRef, storyRef, onRefresh }) {
  const [roast, setRoast] = useState(false);
  const [kind, setKind] = useState('story'); // 'story' 9:16 | 'post' 4:5; önizleme seçilen biçimi gösterir
  return (
    <div className="body split share">
      <div className="share-preview">
        {/* yakalanan kartlar ekran dışında sabit boyutta durur (PNG ekran boyutundan etkilenmez); görünen, küçültülmüş kopyadır */}
        <div className="story-offscreen" aria-hidden="true"><SummaryCard w={w} ref={cardRef} roast={roast} /></div>
        <div className={kind === 'story' ? 'story-thumb' : 'story-thumb post-thumb'}><SummaryCard w={w} variant={kind === 'story' ? 'story' : undefined} roast={roast} /></div>
        <p className="hint">{kind === 'story' ? 'Story, 1080 x 1920' : 'Post, 4:5'}</p>
      </div>
      <div className="col share-side">
      <div className="story-offscreen" aria-hidden="true"><SummaryCard w={w} ref={storyRef} variant="story" roast={roast} /></div>
      <h2 className="wide-only">Share your year</h2>
      <p className="sub wide-only">Pick a format, then send the image or the link.</p>
      <Boundary><Suspense fallback={null}><ShareDock wrapped={w} targetRef={cardRef} storyRef={storyRef} kind={kind} onKind={setKind} roast={roast} onRoast={setRoast} /></Suspense></Boundary>
      <div className="share-foot">
        <HowCalculated />
        <button type="button" className="link" onClick={onRefresh}>Refresh data</button>
      </div>
      </div>
    </div>
  );
}
