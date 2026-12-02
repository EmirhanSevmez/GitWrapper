import en from '../i18n/en.js';

/**
 * Saf ve deterministik rozet kuralları: aynı veri -> aynı rozetler. Ad ve açıklama dil sözlüğünden (t) gelir.
 * byHour null ise (saat verisi alınamadı) saat rozeti listeye hiç girmez; kilitli göstermek yanıltıcı olurdu.
 * @returns {{id:string, icon:string, name:string, desc:string, earned:boolean}[]}
 */
export function badgesFor(w, t = en) {
  const c = w.totals;
  const weekend = (w.byWeekday[0] + w.byWeekday[6]) / (w.byWeekday.reduce((a, b) => a + b, 0) || 1);
  const h = w.byHour;
  return [
    ['centurion', '💯', c.commits >= 100],
    ['thousandaire', '🚀', c.commits >= 1000],
    ['on-a-roll', '🔥', w.streak.longest >= 7],
    ['unbreakable', '🔗', w.streak.longest >= 30],
    ['big-day', '⚡', (w.busiestDay?.count ?? 0) >= 20],
    ['weekend-shift', '🎮', weekend >= 0.3],
    h && ['3am-club', '🌙', h.slice(0, 5).some((n) => n > 0)],
    ['polyglot', '🌍', w.languages.length >= 4],
    ['team-player', '🤝', c.prs >= 20],
    ['star-collector', '⭐', c.starsEarned >= 100],
    ['fresh-start', '🌱', c.reposCreated >= 5],
  ].filter(Boolean).map(([id, icon, earned]) => ({ id, icon, name: t.badges.list[id][0], desc: t.badges.list[id][1], earned }));
}
