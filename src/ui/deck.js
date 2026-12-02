import { Opening, Calendar, Hours, Weekdays, Records, Languages, Repos, Messages, Badges, Persona, Quiz, Share } from './slides.jsx';
import { hoursQuiz, languageQuiz, weekdayQuiz } from './quiz.js';
import { isQuiet, sum } from './stats.js';

const hasHours = (w) => !!w.byHour && sum(w.byHour) > 0;

// quiz: tahmin sorusu üreten işlev; soru slaytı cevaplanana ya da geçilene kadar bekler (ms: 0).
// Slayt başlıkları dil sözlüğünde (titles[id]).
// tone: slayt rengi (CSS data-tone). ms: otomatik ilerleme süresi, 0 = otomatik yok. has: verisi yoksa slayt atlanır.
const SLIDES = [
  { id: 'open', tone: 'green', ms: 6500, C: Opening },
  { id: 'calendar', tone: 'blue', ms: 7000, C: Calendar },
  { id: 'q-hours', tone: 'purple', ms: 0, C: Quiz, quiz: hoursQuiz, has: hasHours },
  { id: 'hours', tone: 'purple', ms: 6500, C: Hours, has: hasHours },
  { id: 'q-weekdays', tone: 'pink', ms: 0, C: Quiz, quiz: weekdayQuiz },
  { id: 'weekdays', tone: 'pink', ms: 6000, C: Weekdays },
  { id: 'records', tone: 'orange', ms: 6000, C: Records, has: (w) => w.streak.longest > 0 || !!w.busiestDay },
  { id: 'q-languages', tone: 'blue', ms: 0, C: Quiz, quiz: languageQuiz, has: (w) => w.languages.length > 1 },
  { id: 'languages', tone: 'blue', ms: 6000, C: Languages, has: (w) => w.languages.length > 0 },
  { id: 'repos', tone: 'green', ms: 6500, C: Repos, has: (w) => w.topRepos.length > 0 },
  { id: 'messages', tone: 'purple', ms: 7000, C: Messages, has: (w) => !!w.messages },
  { id: 'badges', tone: 'orange', ms: 8000, C: Badges },
  { id: 'persona', tone: 'pink', ms: 7000, C: Persona },
  { id: 'share', tone: 'dark', ms: 0, C: Share },
];

/** Bu veriyle gösterilecek slaytlar. Hiç katkı yoksa yalnızca açılış ve özet kartı. */
export const deckFor = (w) => SLIDES.filter((s) => (isQuiet(w) ? s.id === 'open' || s.id === 'share' : !s.has || s.has(w)));
