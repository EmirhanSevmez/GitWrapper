// Veriden çıkan şakalar. Saf işlevler; aynı veri hep aynı satırı verir.

const CONFESSIONS = {
  fix: (n) => `You wrote "fix" ${n} times. Something was clearly broken.`,
  wip: (n) => `${n} commits say "wip". Some of them still are.`,
  final: (n) => `"final" appears ${n} times. It was not final.`,
  typo: (n) => `${n} commits fixed a typo. The number of typos shipped is unknown.`,
  update: (n) => `"update" ${n} times. Updated what stays between you and git.`,
  revert: (n) => `${n} reverts. Each one was a good idea at the time.`,
  temp: (n) => `${n} "temp" commits. All of them are still there.`,
  test: (n) => `"test" ${n} times. Whether tests were written is a separate question.`,
  merge: (n) => `"merge" ${n} times. We did not count the conflicts.`,
  oops: (n) => `"oops" ${n} times. At least the log is honest.`,
};

/** En sık kullanılan kelimelerden en çok 2 itiraf satırı. */
export const confessions = (topWords) => topWords
  .filter((t) => t.count > 1 && CONFESSIONS[t.word.toLowerCase()])
  .slice(0, 2)
  .map((t) => CONFESSIONS[t.word.toLowerCase()](t.count));

/** İlk ve son katkı arasındaki en uzun katkısız dönem. Yoksa null. */
export function longestGap(calendar) {
  const first = calendar.findIndex((d) => d.count > 0);
  const last = calendar.findLastIndex((d) => d.count > 0);
  let best = null;
  for (let i = first, run = 0; first >= 0 && i <= last; i++) {
    run = calendar[i].count > 0 ? 0 : run + 1;
    if (run > (best?.days ?? 0)) best = { days: run, start: calendar[i - run + 1].date, end: calendar[i].date };
  }
  return best;
}

export const gapQuip = (days) => (days >= 60 ? 'Git assumed you had moved on.' : days >= 21 ? 'A sabbatical, presumably.' : 'We will call it a vacation.');

// Kartın "roast" sürümü: persona kimliğine göre tek cümle (persona.js ile aynı kimlikler).
export const ROASTS = {
  ghost: 'Technically a developer. The evidence is thin.',
  'streak-machine': 'The graph is green. Whether the commits were needed is another matter.',
  marathoner: 'Has not taken a day off. Was not asked to work them either.',
  'night-owl': 'Ships at 3am. Debugs it at 9am.',
  'early-bird': 'Pushes before coffee. The diffs show it.',
  'weekend-warrior': 'Has a hobby. It is the same as the job.',
  'one-repo-loyalist': 'One repo got everything. The others are listed as missing.',
  'pr-diplomat': 'Opens a pull request to move a comma.',
  polyglot: 'Writes many languages, all with the same accent.',
  'steady-hand': 'Reliable, consistent, and impossible to make a meme about.',
};
