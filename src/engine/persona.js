const pct = (n) => Math.round(n * 100) + '%';
const sum = (a, from, to) => a.slice(from, to).reduce((x, y) => x + y, 0);

const PERSONAS = {
  ghost: ['Ghost', 'You were here. The commit log just cannot prove it.'],
  'streak-machine': ['Streak Machine', 'You fed the contribution graph every single day, like a pet.'],
  marathoner: ['Marathoner', 'Most people take days off. You heard about that once.'],
  'night-owl': ['Night Owl', 'Your best work ships long after everyone else has logged off.'],
  'early-bird': ['Early Bird', 'Your commits arrive before most people find their coffee.'],
  'weekend-warrior': ['Weekend Warrior', 'Saturday is just Monday with fewer meetings.'],
  'one-repo-loyalist': ['One-Repo Loyalist', 'One repository got nearly all of your attention. The others noticed.'],
  'pr-diplomat': ['PR Diplomat', 'You rarely push straight to main. Your reviewers thank you.'],
  polyglot: ['Polyglot', 'You switch languages the way other people switch tabs.'],
  'steady-hand': ['Steady Hand', 'No heroics, no all-nighters. Just steady work.'],
};

/** Saf ve deterministik: ilk eşleşen kural kazanır. w: totals, byHour (null olabilir), byWeekday, calendar, streak, topRepos, languages içeren Wrapped. */
export function pickPersona(w) {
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
  const peak = h ? String(h.indexOf(Math.max(...h))).padStart(2, '0') + ':00' : '';

  const rules = [
    ['ghost', total < 20, [`Only ${total} commits in ${w.year}.`, `${activeDays} active days all year.`]],
    ['streak-machine', w.streak.longest >= 30, [`${w.streak.longest} days in a row with a commit.`, `It ran from ${w.streak.start} to ${w.streak.end}.`]],
    ['marathoner', activeDays >= 200, [`Committed on ${activeDays} different days.`, `That is ${pct(activeDays / w.calendar.length)} of the year.`]],
    ['night-owl', night >= 0.35, [`${pct(night)} of commits landed between 22:00 and 05:00.`, `Your busiest hour was ${peak}.`]],
    ['early-bird', early >= 0.3, [`${pct(early)} of commits landed between 05:00 and 09:00.`, `Your busiest hour was ${peak}.`]],
    ['weekend-warrior', weekend >= 0.4, [`${pct(weekend)} of commits happened on a weekend.`, `Only 2 of 7 days, yet ${pct(weekend)} of the work.`]],
    ['one-repo-loyalist', total >= 50 && topShare >= 0.7, [`${pct(topShare)} of commits went to ${top?.name}.`, `${top?.commits} commits in a single repo.`]],
    ['pr-diplomat', w.totals.prs >= 20 && w.totals.prs * 4 >= total, [`${w.totals.prs} pull requests opened.`, `That is one PR for every ${Math.max(1, Math.round(total / w.totals.prs))} commits.`]],
    ['polyglot', bigLangs >= 4, [`${bigLangs} languages with a real share of your work.`, `Led by ${w.languages[0]?.name} at ${pct(w.languages[0]?.share ?? 0)}.`]],
  ];
  const hit = rules.find((r) => r[1]);
  const id = hit ? hit[0] : 'steady-hand';
  const reasons = hit ? hit[2] : [`${total} commits across ${activeDays} active days.`, `Longest streak: ${w.streak.longest} days.`];
  return { id, title: PERSONAS[id][0], tagline: PERSONAS[id][1], reasons };
}
