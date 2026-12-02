import { isValidUsername } from '../src/data/github.js';
import { summarize } from '../src/engine/summarize.js';

// Düz Node req/res ile çalışır (Vercel'de de, Vite dev ara katmanında da).
const QUERY = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login name avatarUrl createdAt
    followers { totalCount }
    publicRepos: repositories(privacy: PUBLIC) { totalCount }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, first: 100, orderBy: { field: STARGAZERS, direction: DESC }) {
      nodes { stargazerCount createdAt }
    }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions restrictedContributionsCount
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
      commitContributionsByRepository(maxRepositories: 25) {
        contributions { totalCount }
        repository { name nameWithOwner url stargazerCount isPrivate primaryLanguage { name color } }
      }
    }
  }
}`;

export default async function handler(req, res) {
  const send = (status, body, cache = 'no-store') => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', cache);
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(405, { code: 'NETWORK', message: 'Method not allowed' });
  }

  const q = new URL(req.url, 'http://localhost').searchParams;
  const login = q.get('u');
  const yearText = q.get('year');
  const year = Number(yearText);
  if (!isValidUsername(login) || !/^\d{4}$/.test(yearText ?? '') || year < 2008 || year > new Date().getUTCFullYear()) {
    return send(400, { code: 'INVALID_USERNAME', message: 'Invalid username or year' });
  }
  const token = process.env.GITHUB_TOKEN;
  if (!token) return send(500, { code: 'NETWORK', message: 'Server is not configured' });

  let gh;
  try {
    gh = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'git-wrapper' },
      body: JSON.stringify({ query: QUERY, variables: { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` } }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return send(502, { code: 'NETWORK', message: 'Could not reach GitHub' });
  }
  const limited = () => {
    const reset = Number(gh.headers.get('x-ratelimit-reset')) || Date.now() / 1000 + 60;
    return send(503, { code: 'RATE_LIMIT', message: 'GitHub rate limit reached', resetAt: new Date(reset * 1000).toISOString() });
  };
  if ([401, 403, 429].includes(gh.status)) return limited();
  let body = null;
  try { if (gh.ok) body = await gh.json(); } catch { /* aşağıda 502 */ }
  if (!body) return send(502, { code: 'NETWORK', message: 'GitHub answered with an error' });
  if (body.errors?.some((e) => e.type === 'RATE_LIMITED')) return limited();
  if (!body.data?.user) {
    return body.errors?.some((e) => e.type === 'NOT_FOUND')
      ? send(404, { code: 'NOT_FOUND', message: 'GitHub user not found' })
      : send(502, { code: 'NETWORK', message: 'GitHub answered with an error' });
  }
  return send(200, summarize(body.data.user, year), 'public, s-maxage=86400, stale-while-revalidate=604800');
}
