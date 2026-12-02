import { lazy, Suspense, useState } from 'react';
import { badgesFor } from '../engine/badges.js';
import { confessions, gapQuip, longestGap } from '../engine/jokes.js';
import { personaFor } from '../engine/persona.js';
import { useT } from '../i18n/index.js';
import Avatar from './Avatar.jsx';
import Bars from './Bars.jsx';
import Boundary from './Boundary.jsx';
import Confetti from './Confetti.jsx';
import Heatmap from './Heatmap.jsx';
import SummaryCard from './SummaryCard.jsx';
import { useCountUp } from './hooks.js';
import { HowCalculated } from './Screens.jsx';
import { dayLabel, dayPart, fmt, hourLabel, isQuiet, pct, peak, sum } from './stats.js';

const ShareDock = lazy(() => import('../share/ShareDock.jsx'));

const Title = ({ children }) => <h2>{children}</h2>;
const Sample = ({ w }) => { const t = useT(); return w.commitsSampled && <p className="foot">{t.sample}</p>; };

export function Opening({ w, reduced }) {
  const t = useT();
  const o = t.opening;
  const n = useCountUp(w.totals.commits, reduced);
  const sofar = w.year === new Date().getFullYear();
  if (isQuiet(w)) {
    return (
      <div className="body center-text">
        <Avatar user={w.user} size={104} />
        <p className="eyebrow">{o.wrapped(w.year, false)}</p>
        <h2>{w.user.name || w.user.login}</h2>
        <p className="lead">{o.quiet(w.year, sofar)}</p>
      </div>
    );
  }
  const quip = o.quips[w.totals.commits > 1000 ? 'many' : w.totals.commits < 100 ? 'few' : 'mid'];
  const counts = [w.totals.prs, w.totals.issues, w.totals.starsEarned, w.totals.reposCreated];
  return (
    <div className="body center-text">
      <Avatar user={w.user} size={104} />
      <p className="eyebrow">{o.wrapped(w.year, sofar)}</p>
      <h2>{w.user.name || w.user.login}</h2>
      <p className="mega" aria-label={o.aria(w.totals.commits)}>{fmt(n)}</p>
      <p className="lead">{o.lead(sofar)} {quip}</p>
      <ul className="chips">
        {o.chips.map((label, i) => <li key={label}><b>{fmt(counts[i])}</b> {label}</li>)}
      </ul>
    </div>
  );
}

export function Calendar({ w }) {
  const t = useT();
  const m = peak(w.byMonth);
  const today = new Date().toISOString().slice(0, 10); // gelecek günler "boş gün" sayılmaz
  const past = w.calendar.filter((d) => d.date <= today);
  const active = past.filter((d) => d.count > 0).length;
  return (
    <div className="body">
      <Title>{t.calendar.title(active, past.length - active)}</Title>
      <Heatmap calendar={w.calendar} label={t.calendar.aria(w.year)} />
      <div className="split">
        <p className="lead">{t.calendar.lead(t.months[m], fmt(w.byMonth[m]))}</p>
        <Bars values={w.byMonth} labels={t.months.map((x) => x[0])} names={t.months} highlight={m} label={t.calendar.bars} />
      </div>
    </div>
  );
}

export function Hours({ w }) {
  const t = useT();
  const h = peak(w.byHour);
  const part = dayPart(w.byHour);
  return (
    <div className="body split">
      <div className="col">
        <Title>{t.hours.title(hourLabel(h))}</Title>
        <p className="lead">{t.hours.lead(t.hours.parts[part.id], part.share)} {t.hours.quips[part.id]}</p>
      </div>
      <div className="col">
        <Bars values={w.byHour} labels={w.byHour.map((_, i) => String(i))} names={w.byHour.map((_, i) => hourLabel(i))} highlight={h} labelEvery={6} label={t.hours.bars} />
        <Sample w={w} />
      </div>
    </div>
  );
}

export function Weekdays({ w }) {
  const t = useT();
  const d = peak(w.byWeekday);
  const weekend = pct(w.byWeekday[0] + w.byWeekday[6], sum(w.byWeekday));
  const order = [0, 1, 2, 3, 4, 5, 6].map((i) => (i + t.weekStart) % 7); // tr: pazartesiden başlar
  return (
    <div className="body split">
      <div className="col">
        <Title>{t.byDay.title(t.weekdays[d])}</Title>
        <p className="lead">{t.byDay.lead(weekend)} {weekend > 30 ? t.byDay.heavy : t.byDay.light}</p>
      </div>
      <Bars values={order.map((i) => w.byWeekday[i])} labels={order.map((i) => t.weekdaysShort[i])} names={order.map((i) => t.weekdays[i])} highlight={order.indexOf(d)} label={t.byDay.bars} />
    </div>
  );
}

export function Records({ w }) {
  const t = useT();
  const { busiestDay: b, streak: s } = w;
  const gap = longestGap(w.calendar);
  return (
    <div className="body split">
      <div className="col"><Title>{t.records.title}</Title></div>
      <div className="col">
      {s.longest > 0 && <div className="stat"><span className="mega sm">{s.longest}</span><p>{t.records.streak(s.start && dayLabel(s.start), dayLabel(s.end))}</p></div>}
      {b && <div className="stat"><span className="mega sm">{b.count}</span><p>{t.records.busiest(dayLabel(b.date))}</p></div>}
      {gap && gap.days >= 7 && <p className="sub">{t.records.gap(gap.days, dayLabel(gap.start, 'short'), dayLabel(gap.end, 'short'))} {gapQuip(gap.days, t)}</p>}
      </div>
    </div>
  );
}

export function Languages({ w }) {
  const t = useT();
  const top = w.languages[0];
  return (
    <div className="body split">
      <div className="col">
        <Title>{t.languages.title(top.name)}</Title>
        <div className="stack" role="img" aria-label={t.languages.aria}>
          {w.languages.map((l) => <span key={l.name} style={{ width: `${l.share * 100}%`, background: l.color || '#888' }} />)}
        </div>
      </div>
      <ul className="list">
        {w.languages.map((l) => (
          <li key={l.name}><i style={{ background: l.color || '#888' }} aria-hidden="true" /><span>{l.name}</span><b>{t.pct(Math.round(l.share * 100))}</b></li>
        ))}
      </ul>
    </div>
  );
}

export function Repos({ w }) {
  const t = useT();
  return (
    <div className="body split">
      <div className="col">
        <Title>{t.repos.title}</Title>
        <p className="hint">{t.repos.hint}</p>
      </div>
      <ol className="list repos">
        {w.topRepos.map((r, i) => (
          <li key={r.fullName}>
            <span className="rank" aria-hidden="true">{i + 1}</span>
            <a href={r.url} target="_blank" rel="noopener noreferrer"><span>{r.name}</span><small>{t.repos.meta(r.language, fmt(r.stars))}</small></a>
            <b>{fmt(r.commits)}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Messages({ w }) {
  const t = useT();
  const { shortest, longest, topWords } = w.messages;
  return (
    <div className="body split">
      <div className="col">
      <Title>{t.messages.title}</Title>
      {topWords.length > 0 && (
        <p className="words" aria-label={t.messages.words}>
          {topWords.slice(0, 6).map((x, i) => <span key={x.word} style={{ fontSize: `${Math.max(1, 2.1 - i * 0.28)}rem` }}>{x.word}<sup>{x.count}</sup></span>)}
        </p>
      )}
      {confessions(topWords, t).map((c) => <p className="sub" key={c}>{c}</p>)}
      </div>
      <div className="col">
      {shortest && <figure><figcaption>{t.messages.shortest}</figcaption><blockquote>{shortest}</blockquote></figure>}
      {longest && <figure><figcaption>{t.messages.longest}</figcaption><blockquote className="clip">{longest}</blockquote></figure>}
      <Sample w={w} />
      </div>
    </div>
  );
}

export function Quiz({ quiz, picked, onPick, reduced }) {
  const t = useT();
  const done = picked != null;
  const right = done && picked === quiz.answer;
  return (
    <div className="body center-text">
      <h2>{quiz.q}</h2>
      <div className="quiz" role="group" aria-label={t.quiz.aria}>
        {quiz.options.map((o, i) => (
          <button type="button" key={o} disabled={done} className={!done ? '' : i === quiz.answer ? 'right' : i === picked ? 'wrong' : ''} onClick={() => onPick(i)}>{o}</button>
        ))}
      </div>
      <p className="hint" aria-live="polite">{!done ? t.quiz.hint : right ? t.quiz.right : t.quiz.wrong(quiz.options[quiz.answer])}</p>
      {right && !reduced && <Confetti n={24} />}
    </div>
  );
}

export function Badges({ w, score }) {
  const t = useT();
  const all = badgesFor(w, t);
  return (
    <div className="body">
      <Title>{t.badges.title(all.filter((b) => b.earned).length, all.length)}</Title>
      <ul className="badges">
        {all.map((b) => (
          <li key={b.id} className={b.earned ? 'on' : ''}>
            <span aria-hidden="true">{b.icon}</span><b>{b.name}</b><small>{b.desc}</small>
            <span className="count">{b.earned ? t.badges.unlocked : t.badges.locked}</span>
          </li>
        ))}
      </ul>
      {score.total > 0 && <p className="hint">{t.badges.score(score.right, score.total)} {score.right === score.total ? t.badges.scoreAll : t.badges.scoreSome}</p>}
    </div>
  );
}

export function Persona({ w, reduced }) {
  const t = useT();
  const p = personaFor(w, t);
  return (
    <div className="body center-text">
      <p className="eyebrow">{t.persona.eyebrow}</p>
      <h2 className="mega persona">{p.title}</h2>
      <p className="lead">{p.tagline}</p>
      {p.reasons.length > 0 && <ul className="reasons">{p.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
      {!reduced && <Confetti />}
    </div>
  );
}

export function Share({ w, cardRef, storyRef, onRefresh }) {
  const t = useT();
  const [roast, setRoast] = useState(false);
  const [kind, setKind] = useState('story'); // 'story' 9:16 | 'post' 4:5; önizleme seçilen biçimi gösterir
  return (
    <div className="body split share">
      <div className="share-preview">
        {/* yakalanan kartlar ekran dışında sabit boyutta durur (PNG ekran boyutundan etkilenmez); görünen, küçültülmüş kopyadır */}
        <div className="story-offscreen" aria-hidden="true"><SummaryCard w={w} ref={cardRef} roast={roast} /></div>
        <div className={kind === 'story' ? 'story-thumb' : 'story-thumb post-thumb'}><SummaryCard w={w} variant={kind === 'story' ? 'story' : undefined} roast={roast} /></div>
        <p className="hint">{kind === 'story' ? t.share.story : t.share.post}</p>
      </div>
      <div className="col share-side">
      <div className="story-offscreen" aria-hidden="true"><SummaryCard w={w} ref={storyRef} variant="story" roast={roast} /></div>
      <h2 className="wide-only">{t.share.h}</h2>
      <p className="sub wide-only">{t.share.sub}</p>
      <Boundary><Suspense fallback={null}><ShareDock wrapped={w} targetRef={cardRef} storyRef={storyRef} kind={kind} onKind={setKind} roast={roast} onRoast={setRoast} /></Suspense></Boundary>
      <div className="share-foot">
        <HowCalculated />
        <button type="button" className="link" onClick={onRefresh}>{t.share.refresh}</button>
      </div>
      </div>
    </div>
  );
}
