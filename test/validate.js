// Wrapped nesnesinin sözleşmeye (src/contract.js) uyup uymadığını alan alan kontrol eder. Hata listesi döner; boşsa uygun.
export function validateWrapped(w, year) {
  const errs = [];
  const ok = (cond, msg) => { if (!cond) errs.push(msg); };
  const isInt = (n) => Number.isInteger(n) && n >= 0;
  const str = (s) => typeof s === 'string' && s.length > 0;
  const arr = (a, n, name) => ok(Array.isArray(a) && a.length === n && a.every(isInt), `${name}: ${n} negatif olmayan tamsayı bekleniyordu`);

  ok(w.year === year, 'year');
  const u = w.user || {};
  ok(str(u.login) && (u.name === null || typeof u.name === 'string') && str(u.avatarUrl) && str(u.createdAt) && isInt(u.followers) && isInt(u.publicRepos), 'user');
  const t = w.totals || {};
  ok(['commits', 'prs', 'issues', 'starsEarned', 'reposCreated'].every((k) => isInt(t[k])), 'totals');
  ok(typeof w.commitsSampled === 'boolean', 'commitsSampled');

  const days = new Date(Date.UTC(year + 1, 0, 1)) - new Date(Date.UTC(year, 0, 1));
  ok(Array.isArray(w.calendar) && w.calendar.length === days / 864e5, 'calendar uzunluğu');
  ok(w.calendar?.every((d, i, a) => /^\d{4}-\d\d-\d\d$/.test(d.date) && d.date.startsWith(String(year)) && isInt(d.count) && (i === 0 || a[i - 1].date < d.date)), 'calendar öğeleri/sıra');
  if (w.byHour !== null) arr(w.byHour, 24, 'byHour');
  arr(w.byWeekday, 7, 'byWeekday');
  arr(w.byMonth, 12, 'byMonth');
  const s = w.streak || {};
  ok(isInt(s.longest) && (s.longest === 0 ? s.start === null && s.end === null : str(s.start) && str(s.end)), 'streak');
  ok(w.busiestDay === null || (str(w.busiestDay.date) && isInt(w.busiestDay.count)), 'busiestDay');

  const l = w.languages;
  ok(Array.isArray(l) && l.length <= 6 && l.every((x, i) => str(x.name) && /^#[0-9a-f]{6}$/i.test(x.color) && x.share > 0 && x.share <= 1 && (i === 0 || l[i - 1].share >= x.share)), 'languages');
  const r = w.topRepos;
  ok(Array.isArray(r) && r.length <= 5 && r.every((x, i) => str(x.name) && str(x.fullName) && str(x.url) && isInt(x.commits) && isInt(x.stars) && (x.language === null || str(x.language)) && (i === 0 || r[i - 1].commits >= x.commits)), 'topRepos');
  const m = w.messages;
  ok(m === null || ((m.shortest === null || str(m.shortest)) && (m.longest === null || str(m.longest)) && Array.isArray(m.topWords) && m.topWords.every((x) => str(x.word) && isInt(x.count))), 'messages');
  const p = w.persona || {};
  ok(str(p.id) && str(p.title) && str(p.tagline) && Array.isArray(p.reasons) && p.reasons.length >= 2 && p.reasons.every(str), 'persona');
  return errs;
}
