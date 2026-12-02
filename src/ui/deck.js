import { Opening, Calendar, Hours, Weekdays, Records, Languages, Repos, Messages, Persona, Share } from './slides.jsx';
import { isQuiet, sum } from './stats.js';

// tone: slayt rengi (CSS data-tone). ms: otomatik ilerleme süresi, 0 = otomatik yok. has: verisi yoksa slayt atlanır.
const SLIDES = [
  { id: 'open', title: 'Overview', tone: 'green', ms: 6500, C: Opening },
  { id: 'calendar', title: 'Your year at a glance', tone: 'blue', ms: 7000, C: Calendar },
  { id: 'hours', title: 'Time of day', tone: 'purple', ms: 6500, C: Hours, has: (w) => !!w.byHour && sum(w.byHour) > 0 },
  { id: 'weekdays', title: 'Day of the week', tone: 'pink', ms: 6000, C: Weekdays },
  { id: 'records', title: 'Personal records', tone: 'orange', ms: 6000, C: Records, has: (w) => w.streak.longest > 0 || !!w.busiestDay },
  { id: 'languages', title: 'Languages', tone: 'blue', ms: 6000, C: Languages, has: (w) => w.languages.length > 0 },
  { id: 'repos', title: 'Top repositories', tone: 'green', ms: 6500, C: Repos, has: (w) => w.topRepos.length > 0 },
  { id: 'messages', title: 'Commit messages', tone: 'purple', ms: 7000, C: Messages, has: (w) => !!w.messages },
  { id: 'persona', title: 'Your developer persona', tone: 'pink', ms: 7000, C: Persona },
  { id: 'share', title: 'Share', tone: 'dark', ms: 0, C: Share },
];

/** Bu veriyle gösterilecek slaytlar. Hiç katkı yoksa yalnızca açılış ve özet kartı. */
export const deckFor = (w) => SLIDES.filter((s) => (isQuiet(w) ? s.id === 'open' || s.id === 'share' : !s.has || s.has(w)));
