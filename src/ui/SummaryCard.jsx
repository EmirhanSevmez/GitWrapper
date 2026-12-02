import { badgesFor } from '../engine/badges.js';
import { personaFor } from '../engine/persona.js';
import { useT } from '../i18n/index.js';
import Avatar from './Avatar.jsx';
import Heatmap from './Heatmap.jsx';
import { dayLabel, fmt, hourLabel, peak, sum } from './stats.js';

// Sabit kart; dış yazı tipi yok (sistem yazı tipi), yalnızca avatar uzaktan gelir. Metinler seçili dilde.
// variant 'post' = 4:5 kart; 'story' = 1080x1920 (9:16) paylaşım görseli. roast: persona cümlesinin iğneleyici sürümü.
export default function SummaryCard({ w, ref, variant = 'post', roast = false }) {
  const t = useT();
  const c = t.card;
  const story = variant === 'story';
  const top = w.languages[0];
  const repo = w.topRepos[0];
  const persona = personaFor(w, t);
  const badges = badgesFor(w, t).filter((b) => b.earned);
  const shown = badges.slice(0, story ? 4 : 3); // tek satır; gerisi "+N more"
  const commits = fmt(w.totals.commits);
  const long = (v, n) => (String(v).length > n ? 'long' : undefined); // uzun değer küçülür ve alt satıra geçer, kesilmez
  const activeDays = w.calendar.filter((d) => d.count > 0).length;
  return (
    <div className={story ? 'card card-story' : 'card'} ref={ref}>
      <div className="card-head">
        <Avatar user={w.user} size={story ? 128 : 44} />
        <div>
          <strong>{w.user.name || w.user.login}</strong>
          <span>@{w.user.login}</span>
        </div>
        <em>{w.year}</em>
      </div>
      <div>
        <p className="card-persona">{persona.title}</p>
        {(story || roast) && <p className="card-tag">{(roast && t.persona.roasts[persona.id]) || persona.tagline}</p>}
      </div>
      <p className="card-big" style={story ? { fontSize: Math.min(260, Math.round(1150 / commits.length)) } : undefined}>{commits}<small> {c.commits}</small></p>
      <div className="card-map">
        <Heatmap calendar={w.calendar} label={c.heatmap} color="#39d353" />
        {story && <p className="card-cap">{c.cap(activeDays, w.busiestDay && dayLabel(w.busiestDay.date, 'short'), w.busiestDay?.count)}</p>}
      </div>
      <dl className="card-grid">
        <div><dt>{c.topLang}</dt><dd className={long(top?.name, 12)}>{top ? top.name : c.na}</dd></div>
        <div><dt>{c.topRepo}</dt><dd className={long(repo?.name, 12)}>{repo ? repo.name : c.na}</dd></div>
        <div><dt>{c.streak}</dt><dd>{c.days(w.streak.longest)}</dd></div>
        <div><dt>{c.peak}</dt><dd>{w.byHour && sum(w.byHour) > 0 ? hourLabel(peak(w.byHour)) : c.na}</dd></div>
        <div><dt>{c.prs}</dt><dd>{fmt(w.totals.prs)}</dd></div>
        <div><dt>{c.stars}</dt><dd>{fmt(w.totals.starsEarned)}</dd></div>
      </dl>
      {w.languages.length > 0 && (
        <div className="card-langs">
          <div className="card-langbar">
            {w.languages.map((l) => <i key={l.name} style={{ flex: l.share, background: l.color }} />)}
          </div>
          <ul>
            {w.languages.slice(0, story ? 4 : 3).map((l) => (
              <li key={l.name}><i style={{ background: l.color }} />{l.name} {t.pct(Math.round(l.share * 100))}</li>
            ))}
          </ul>
        </div>
      )}
      {badges.length > 0 && (
        <ul className="card-badges">
          {shown.map((b) => <li key={b.id}>{b.name}</li>)}
          {badges.length > shown.length && <li>{c.more(badges.length - shown.length)}</li>}
        </ul>
      )}
      <p className="card-foot">{story && <span>git-wrapper.vercel.app</span>}GitWrapped {w.year}</p>
    </div>
  );
}
