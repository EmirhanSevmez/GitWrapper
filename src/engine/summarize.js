import { pickPersona } from './persona.js';

const OTHER_COLOR = '#8b949e';

/** Saf: GitHub GraphQL `user` düğümü -> Wrapped (byHour/messages null; onları tarayıcı doldurur). Özel repolar çıktıya girmez. */
export function summarize(u, year) {
  const cc = u.contributionsCollection;
  const byDate = new Map();
  for (const week of cc.contributionCalendar.weeks) for (const d of week.contributionDays) byDate.set(d.date, d.contributionCount);

  const today = new Date().toISOString().slice(0, 10); // gelecek günler takvimde kalır ama hiçbir hesaba girmez
  const calendar = [];
  const byWeekday = Array(7).fill(0);
  const byMonth = Array(12).fill(0);
  const streak = { longest: 0, start: null, end: null };
  let busiestDay = null;
  let run = 0;
  for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    const count = date > today ? 0 : byDate.get(date) ?? 0;
    calendar.push({ date, count });
    byWeekday[d.getUTCDay()] += count;
    byMonth[d.getUTCMonth()] += count;
    run = count > 0 ? run + 1 : 0;
    if (run > streak.longest) Object.assign(streak, { longest: run, start: calendar[calendar.length - run].date, end: date });
    if (count > (busiestDay?.count ?? 0)) busiestDay = { date, count };
  }

  const repos = cc.commitContributionsByRepository
    .filter((r) => !r.repository.isPrivate)
    .map((r) => ({ ...r.repository, commits: r.contributions.totalCount }))
    .sort((a, b) => b.commits - a.commits || a.nameWithOwner.localeCompare(b.nameWithOwner));
  const topRepos = repos.slice(0, 5).map((r) => ({
    name: r.name, fullName: r.nameWithOwner, url: r.url, commits: r.commits, stars: r.stargazerCount, language: r.primaryLanguage?.name ?? null,
  }));

  const lang = new Map(); // dil -> { color, n }, commit sayısıyla ağırlıklı
  for (const r of repos) {
    const l = r.primaryLanguage;
    if (!l) continue;
    const e = lang.get(l.name) ?? { color: /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : OTHER_COLOR, n: 0 };
    e.n += r.commits;
    lang.set(l.name, e);
  }
  const langTotal = [...lang.values()].reduce((s, e) => s + e.n, 0);
  const languages = [...lang]
    .sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([name, e]) => ({ name, color: e.color, share: e.n / langTotal }));

  // ponytail: starsEarned/reposCreated yalnızca yıldıza göre ilk 100 repodan; 100+ repolu hesapta eksik kalabilir
  const owned = u.repositories.nodes;
  const wrapped = {
    year,
    user: { login: u.login, name: u.name ?? null, avatarUrl: u.avatarUrl, createdAt: u.createdAt, followers: u.followers.totalCount, publicRepos: u.publicRepos.totalCount },
    totals: {
      // Özel katkılar: yalnızca kullanıcı GitHub'da "özel katkıları profilimde göster"i açtıysa sıfırdan büyük gelir; sadece sayıdır, repo adı yok.
      // ponytail: GitHub bu sayıda özel PR/issue'ları commit'ten ayırmaz, hepsi commit'e eklenir (profildeki toplamla aynı mantık)
      commits: cc.totalCommitContributions + (cc.restrictedContributionsCount ?? 0),
      prs: cc.totalPullRequestContributions,
      issues: cc.totalIssueContributions,
      starsEarned: owned.reduce((s, r) => s + r.stargazerCount, 0),
      reposCreated: owned.filter((r) => r.createdAt.startsWith(String(year))).length,
    },
    commitsSampled: false,
    calendar, byHour: null, byWeekday, byMonth, streak, busiestDay, languages, topRepos, messages: null,
  };
  wrapped.persona = pickPersona(wrapped);
  return wrapped;
}
