import { badgesFor } from '../engine/badges.js';
import { ROASTS } from '../engine/jokes.js';
import Avatar from './Avatar.jsx';
import Heatmap from './Heatmap.jsx';
import { dayLabel, fmt, hourLabel, peak, sum } from './stats.js';

// Sabit kart; dış yazı tipi yok (sistem yazı tipi), yalnızca avatar uzaktan gelir.
// variant 'post' = ekrandaki 4:5 kart; 'story' = ekran dışında 1080x1920 (9:16) paylaşım görseli.
export default function SummaryCard({ w, ref, variant = 'post', roast = false }) {
  const story = variant === 'story';
  const top = w.languages[0];
  const repo = w.topRepos[0];
  const badges = badgesFor(w).filter((b) => b.earned);
  const shown = badges.slice(0, story ? 4 : 3); // tek satır; gerisi "+N more"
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
        <p className="card-persona">{w.persona.title}</p>
        {(story || roast) && <p className="card-tag">{(roast && ROASTS[w.persona.id]) || w.persona.tagline}</p>}
      </div>
      <p className="card-big">{fmt(w.totals.commits)}<small> commits</small></p>
      <div className="card-map">
        <Heatmap calendar={w.calendar} label="Contribution heatmap" color="#39d353" />
        {story && <p className="card-cap">Active on {activeDays} days{w.busiestDay ? `, busiest ${dayLabel(w.busiestDay.date, 'short')} (${w.busiestDay.count} contributions)` : ''}</p>}
      </div>
      <dl className="card-grid">
        <div><dt>Top language</dt><dd>{top ? top.name : 'n/a'}</dd></div>
        <div><dt>Top repo</dt><dd>{repo ? repo.name : 'n/a'}</dd></div>
        <div><dt>Longest streak</dt><dd>{w.streak.longest} days</dd></div>
        <div><dt>Peak hour</dt><dd>{w.byHour && sum(w.byHour) > 0 ? hourLabel(peak(w.byHour)) : 'n/a'}</dd></div>
        <div><dt>Pull requests</dt><dd>{fmt(w.totals.prs)}</dd></div>
        <div><dt>Total stars</dt><dd>{fmt(w.totals.starsEarned)}</dd></div>
      </dl>
      {w.languages.length > 0 && (
        <div className="card-langs">
          <div className="card-langbar">
            {w.languages.map((l) => <i key={l.name} style={{ flex: l.share, background: l.color }} />)}
          </div>
          <ul>
            {w.languages.slice(0, story ? 4 : 3).map((l) => (
              <li key={l.name}><i style={{ background: l.color }} />{l.name} {Math.round(l.share * 100)}%</li>
            ))}
          </ul>
        </div>
      )}
      {badges.length > 0 && (
        <ul className="card-badges">
          {shown.map((b) => <li key={b.id}>{b.name}</li>)}
          {badges.length > shown.length && <li>+{badges.length - shown.length} more</li>}
        </ul>
      )}
      <p className="card-foot">{story && <span>git-wrapper.vercel.app</span>}GitWrapped {w.year}</p>
    </div>
  );
}
