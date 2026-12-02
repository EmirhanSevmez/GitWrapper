import en from '../i18n/en.js';

const pc = (n) => Math.round(n * 100);
const sum = (a, from, to) => a.slice(from, to).reduce((x, y) => x + y, 0);

/** Saf ve deterministik: ilk eşleşen kural kazanır. t: dil sözlüğü (metinler oradan; varsayılan İngilizce). */
export function pickPersona(w, t = en) {
  const total = w.totals.commits;
  const h = w.byHour; // null = saat verisi yok; saat tabanlı personalar aday olmaz
  const hours = h ? h.reduce((a, b) => a + b, 0) || 1 : 1;
  const activeDays = w.calendar.filter((d) => d.count > 0).length;
  const night = h ? (sum(h, 22, 24) + sum(h, 0, 5)) / hours : 0;
  const early = h ? sum(h, 5, 9) / hours : 0;
  const weekend = (w.byWeekday[0] + w.byWeekday[6]) / (w.byWeekday.reduce((a, b) => a + b, 0) || 1);
  const top = w.topRepos[0];
  const topShare = top ? top.commits / (total || 1) : 0;
  const bigLangs = w.languages.filter((l) => l.share >= 0.1).length;

  const rules = [
    ['ghost', total < 20],
    ['streak-machine', w.streak.longest >= 30],
    ['marathoner', activeDays >= 200],
    ['night-owl', night >= 0.35],
    ['early-bird', early >= 0.3],
    ['weekend-warrior', weekend >= 0.4],
    ['one-repo-loyalist', total >= 50 && topShare >= 0.7],
    ['pr-diplomat', w.totals.prs >= 20 && w.totals.prs * 4 >= total],
    ['polyglot', bigLangs >= 4],
  ];
  const id = rules.find((r) => r[1])?.[0] ?? 'steady-hand';
  const v = {
    total, year: w.year, activeDays, activePct: pc(activeDays / (w.calendar.length || 1)),
    streak: w.streak.longest, start: w.streak.start, end: w.streak.end,
    night: pc(night), early: pc(early), weekend: pc(weekend),
    peak: h ? String(h.indexOf(Math.max(...h))).padStart(2, '0') + ':00' : '',
    top: top?.name, topShare: pc(topShare), topCommits: top?.commits,
    prs: w.totals.prs, per: Math.max(1, Math.round(total / (w.totals.prs || 1))),
    bigLangs, lang: w.languages[0]?.name, langShare: pc(w.languages[0]?.share ?? 0),
  };
  const [title, tagline] = t.persona.names[id];
  return { id, title, tagline, reasons: t.persona.reasons[id](v) };
}

/** Arayüz için: w.persona'nın seçili dildeki hâli. Kimlik yeniden hesapla tutmuyorsa (elle yazılmış örnek veri) yalnızca ad ve cümle çevrilir. */
export function personaFor(w, t) {
  const p = pickPersona(w, t);
  if (p.id === w.persona.id) return p;
  const [title, tagline] = t.persona.names[w.persona.id] ?? [w.persona.title, w.persona.tagline];
  return { ...w.persona, title, tagline };
}
