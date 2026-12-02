// VERİ SÖZLEŞMESİ (lider yazdı; ajanlar bu dosyayı DEĞİŞTİRMEZ, eksik görürse teslim formuna yazar)
//
// Modüller arası tek arayüz:
//   src/data/index.js   -> export async function getWrapped(username, year, onProgress) : Promise<Wrapped>
//                          onProgress({ step: string, done: number, total: number }) isteğe bağlı
//                          Hata: throw new WrappedError(code, message)  code: 'NOT_FOUND' | 'RATE_LIMIT' | 'NETWORK' | 'INVALID_USERNAME'
//                          RATE_LIMIT hatasında error.resetAt (Date) dolu olur.
//   src/share/ShareDock.jsx -> export default function ShareDock({ wrapped, targetRef, storyRef, kind, onKind, roast, onRoast })  kind: 'story' | 'post'
//                          targetRef: paylaşılacak kart DOM düğümünün React ref'i
//   api/wrapped.js       -> Vercel fonksiyonu: GET /api/wrapped?u={login}&year={Y} ; GITHUB_TOKEN ile tek GraphQL isteği,
//                          byHour ve messages DIŞINDAKİ her şeyi döndürür (byHour: null, messages: null). Token asla tarayıcıya gitmez.
//                          getWrapped önce bunu çağırır, sonra tarayıcıdan en çok 5 commit araması ile byHour/messages'ı doldurmayı dener.
//   src/ui/              -> yalnızca Wrapped nesnesini tüketir, GitHub'a kendisi istek atmaz.
//
/**
 * @typedef {Object} Wrapped
 * @property {number} year
 * @property {{login:string, name:string|null, avatarUrl:string, createdAt:string, followers:number, publicRepos:number}} user
 * @property {{commits:number, prs:number, issues:number, starsEarned:number, reposCreated:number}} totals
 *           commits: yıl içi toplam; starsEarned: kendi repolarındaki toplam yıldız; reposCreated: o yıl açılan repo
 * @property {boolean} commitsSampled  true ise byHour ve messages bir örneklemden (calendar/byWeekday/byMonth/streak artık sunucudan, tam)
 * @property {{date:string, count:number}[]} calendar  yılın HER günü, 'YYYY-MM-DD', artan sırada
 * @property {number[]|null} byHour  24 eleman, commit'in yazarının yerel saatine göre. null = saat verisi alınamadı (tarayıcı araması kotaya takıldı); arayüz o slaytı atlar
 * @property {number[]} byWeekday  7 eleman, 0 = Pazar
 * @property {number[]} byMonth    12 eleman, 0 = Ocak
 * @property {{longest:number, start:string|null, end:string|null}} streak  art arda commit'li gün
 * @property {{date:string, count:number}|null} busiestDay
 * @property {{name:string, color:string, share:number}[]} languages  share 0..1, azalan, en çok 6
 * @property {{name:string, fullName:string, url:string, commits:number, stars:number, language:string|null}[]} topRepos  commit'e göre azalan, en çok 5
 * @property {{shortest:string|null, longest:string|null, topWords:{word:string,count:number}[]}|null} messages  null = alınamadı; arayüz o slaytı atlar
 * @property {{id:string, title:string, tagline:string, reasons:string[]}} persona  aynı veri -> hep aynı persona (rastgelelik yok)
 */

export class WrappedError extends Error {
  constructor(code, message, resetAt = null) {
    super(message);
    this.code = code;
    this.resetAt = resetAt;
  }
}

const days = (year) => {
  const out = [];
  for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
    const i = out.length;
    // sahte ama deterministik desen: hafta içi yoğun, ara sıra boş günler
    out.push({ date: d.toISOString().slice(0, 10), count: (i * 7 + 3) % 11 < 4 ? 0 : (i * 13) % 9 });
  }
  return out;
};

/** @type {Wrapped} Arayüz ve paylaşım ajanları gerçek veri katmanı bitene kadar bununla çalışır. */
export const mockWrapped = {
  year: 2026,
  user: { login: 'octocat', name: 'The Octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4', createdAt: '2011-01-25T18:44:36Z', followers: 4200, publicRepos: 8 },
  totals: { commits: 842, prs: 37, issues: 12, starsEarned: 318, reposCreated: 5 },
  commitsSampled: false,
  calendar: days(2026),
  byHour: [9, 4, 2, 1, 0, 0, 1, 3, 12, 30, 44, 51, 38, 47, 60, 58, 49, 41, 36, 52, 71, 88, 79, 66],
  byWeekday: [96, 131, 140, 122, 118, 109, 126],
  byMonth: [40, 55, 71, 62, 90, 48, 33, 77, 102, 95, 88, 81],
  streak: { longest: 23, start: '2026-09-02', end: '2026-09-24' },
  busiestDay: { date: '2026-09-14', count: 31 },
  languages: [
    { name: 'TypeScript', color: '#3178c6', share: 0.46 },
    { name: 'Go', color: '#00ADD8', share: 0.27 },
    { name: 'Python', color: '#3572A5', share: 0.15 },
    { name: 'CSS', color: '#663399', share: 0.12 },
  ],
  topRepos: [
    { name: 'hello-world', fullName: 'octocat/hello-world', url: 'https://github.com/octocat/hello-world', commits: 311, stars: 210, language: 'TypeScript' },
    { name: 'spoon-knife', fullName: 'octocat/spoon-knife', url: 'https://github.com/octocat/spoon-knife', commits: 204, stars: 90, language: 'Go' },
    { name: 'dotfiles', fullName: 'octocat/dotfiles', url: 'https://github.com/octocat/dotfiles', commits: 97, stars: 18, language: 'Python' },
  ],
  messages: { shortest: 'fix', longest: 'refactor the whole auth flow because the previous approach kept leaking sessions on logout', topWords: [{ word: 'fix', count: 143 }, { word: 'update', count: 88 }, { word: 'wip', count: 41 }] },
  persona: { id: 'night-owl', title: 'Night Owl', tagline: 'Your best work ships long after everyone else has logged off.', reasons: ['41% of commits after 20:00', 'Busiest hour: 21:00', '23-day streak in September'] },
};
