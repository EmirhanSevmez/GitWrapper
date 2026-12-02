# GitWrapped

[![CI](https://github.com/EmirhanSevmez/GitWrapper/actions/workflows/ci.yml/badge.svg)](https://github.com/EmirhanSevmez/GitWrapper/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Live demo: https://git-wrapper.vercel.app

| Start | Calendar slide | Summary card |
|---|---|---|
| <img src="docs/screenshots/1-home.png" width="200" alt="Start screen"> | <img src="docs/screenshots/2-calendar.png" width="200" alt="Calendar slide"> | <img src="docs/screenshots/3-summary.png" width="200" alt="Summary card slide"> |

The screenshots use fake data (`?mock=1`), not a real account.

Type a GitHub username and get that user's year on GitHub as a set of story slides.

## Features

- Story slides with tap and keyboard navigation (arrow keys, space to pause, Escape to close) and auto-advance.
- Totals for commits, pull requests, issues and new repositories, plus GitHub's contribution calendar as a heatmap.
- Loudest month, weekday split, commit hours, longest streak and busiest day.
- Top languages and top repositories, and commit-message habits (most used words, shortest and longest message).
- A deterministic "developer persona" with the data that earned it.
- A guessing game between slides (time of day, weekday, top language) with a score, achievement badges unlocked by fixed rules, and confetti.
- Shareable summary card as a PNG in two formats: Story 9:16 (1080x1920, the default) or Post 4:5. Native share sheet, PNG download, link copy, X and LinkedIn links. Deep link: `?u=<login>&year=<year>`.
- Year picker (last year is the default in January), a "How is this calculated?" note and a "Refresh data" button that skips the browser cache.
- Dedicated screens for quiet years, missing commit times and rate limits.

## How it works

```mermaid
graph LR
    B[Browser] -- "GET /api/wrapped?u=&year=" --> F["/api/wrapped (Vercel function, token from env)"]
    F -- "one GraphQL request" --> G[GitHub GraphQL API]
    B -. "optional: up to 5 commit searches (hours, messages)" .-> S[GitHub Search API]
```

- The server function reads the public contribution data with a single GraphQL request and returns it with a 24-hour edge cache.
- The browser then tries up to five unauthenticated commit searches to fill in commit hours and messages. If GitHub's search limit blocks them, those two slides are left out.
- Aggregation, the persona and rendering run in the browser. The share image is drawn with `html2canvas`, loaded on demand.

## Privacy and security

- The GitHub token lives only in the server environment (`GITHUB_TOKEN`). It is never sent to the browser.
- Only public GitHub data is read. Private contributions are not visible.
- No database and no accounts. The only thing stored is a 24-hour cache of the result in the visitor's `localStorage`.
- To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Known limits

- Public activity only; the numbers differ from your own profile if you have private work.
- Commit hours and messages come from a sample: at most 500 commits from your five most-committed repositories. They can be missing entirely when GitHub's search limit (10 requests per minute per IP, unauthenticated) is hit.
- "Total stars" is all-time, counted over your own non-fork repositories (first 100 by stars). It is not a yearly number.
- The server shares one token, so heavy traffic can exhaust its quota; the app then shows a "too many people" screen.
- Results can be up to 24 hours old. "Refresh data" clears the browser copy, but the server's edge cache may still serve the same data.
- The share image was checked in a Chromium browser only, not in Safari/iOS or Firefox.

## Run locally

Requires Node.js (current LTS).

```bash
git clone https://github.com/EmirhanSevmez/GitWrapper.git
cd GitWrapper
cp .env.example .env.local
# put a token in .env.local (see below)
npm install
npm run dev      # http://localhost:5173
```

Create the token at GitHub > Settings > Developer settings > Personal access tokens > Tokens (classic) > Generate new token, and tick no scopes. A token without scopes can only read public data, which is all this app needs.

The dev server serves `/api/wrapped` itself. In development, `?mock=1&u=octocat` shows fake data without any request (variants: `nohours`, `empty`, `notfound`, `ratelimit`, `network`). The mock is not part of the production build.

## Deploy to Vercel

1. Push the repository to GitHub and import it in Vercel (New Project). Vite is detected automatically and `api/wrapped.js` is deployed as a function.
2. Under Settings > Environment Variables add `GITHUB_TOKEN` (the scope-less token from above) for Production.
3. Deploy. The site is served from the domain root.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with the local `/api/wrapped` |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build (static only, no `/api`) |
| `npm run lint` | ESLint |
| `npm test` | `node --test` |

## Project structure

```
api/wrapped.js        Vercel function: one GraphQL request, returns the core data
src/contract.js       Shared data contract (Wrapped shape, WrappedError)
src/data/             Client data layer: getWrapped, cache, commit search
src/engine/           Pure functions: summarize, analyze commits, persona
src/ui/               Screens, slides, summary card, dev-only mock
src/share/            Share dock (PNG, native share, links)
src/App.jsx           View state and URL handling
test/                 node --test suites
public/               Icons and web manifest
.github/workflows/    CI (lint, test, build)
```

## License

MIT, see [LICENSE](LICENSE).
