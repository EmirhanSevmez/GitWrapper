/**
 * Saf ve deterministik rozet kuralları: aynı veri -> aynı rozetler.
 * byHour null ise (saat verisi alınamadı) saat rozeti listeye hiç girmez; kilitli göstermek yanıltıcı olurdu.
 * @returns {{id:string, icon:string, name:string, desc:string, earned:boolean}[]}
 */
export function badgesFor(w) {
  const t = w.totals;
  const weekend = (w.byWeekday[0] + w.byWeekday[6]) / (w.byWeekday.reduce((a, b) => a + b, 0) || 1);
  const h = w.byHour;
  return [
    ['centurion', '💯', 'Centurion', '100+ commits', t.commits >= 100],
    ['thousandaire', '🚀', 'Thousandaire', '1,000+ commits', t.commits >= 1000],
    ['on-a-roll', '🔥', 'On a Roll', '7-day streak', w.streak.longest >= 7],
    ['unbreakable', '🔗', 'Unbreakable', '30-day streak', w.streak.longest >= 30],
    ['big-day', '⚡', 'Big Day', '20+ in one day', (w.busiestDay?.count ?? 0) >= 20],
    ['weekend-shift', '🎮', 'Weekend Shift', '30%+ on weekends', weekend >= 0.3],
    h && ['3am-club', '🌙', '3 AM Club', 'Commits after midnight', h.slice(0, 5).some((n) => n > 0)],
    ['polyglot', '🌍', 'Polyglot', '4+ languages', w.languages.length >= 4],
    ['team-player', '🤝', 'Team Player', '20+ pull requests', t.prs >= 20],
    ['star-collector', '⭐', 'Star Collector', '100+ stars', t.starsEarned >= 100],
    ['fresh-start', '🌱', 'Fresh Start', '5+ new repos', t.reposCreated >= 5],
  ].filter(Boolean).map(([id, icon, name, desc, earned]) => ({ id, icon, name, desc, earned }));
}
