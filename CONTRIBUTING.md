# Contributing to GitWrapped

Thank you for considering a contribution. Whether you are fixing a bug, improving the slides or keeping the app fast and light, your help is welcome.

## Reporting Issues

We use GitHub issues to track public bugs and feature requests.

1.  **Check existing issues** before submitting a new one.
2.  **Be descriptive.** Include a clear title, steps to reproduce, screenshots or recordings for UI glitches, and your environment (OS, browser).

## Security

Do not report security vulnerabilities in public issues. Follow [SECURITY.md](SECURITY.md) and use GitHub's "Report a vulnerability" form.

## Local Development Setup

The project is a React + Vite app plus one server function (`api/wrapped.js`) that talks to the GitHub GraphQL API with a token. Prerequisite: Node.js (current LTS).

```bash
git clone https://github.com/EmirhanSevmez/GitWrapper.git
cd GitWrapper
cp .env.example .env.local   # then set GITHUB_TOKEN (a classic token with no scopes is enough)
npm install
npm run dev
```

- `?mock=1&u=octocat` (dev server only) shows fake data without spending API quota. Variants: `nohours`, `empty`, `notfound`, `ratelimit`, `network`.
- `src/contract.js` defines the data shape shared by the server function, the data layer and the UI. Change it deliberately and update the tests.
- Before opening a PR run `npm run lint`, `npm test` and `npm run build`.

## Pull Request Process

We follow a standard Fork -> Branch -> PR workflow.

1.  **Fork** the repository to your own GitHub account.
2.  **Clone** your fork locally.
3.  **Create a new branch** with a descriptive name: `feat/new-feature`, `fix/bug-name` or `docs/update-readme`.
4.  **Make your changes** and push the branch to your fork.
5.  **Submit a Pull Request** to the `main` branch of the original repository, explaining the change and linking relevant issues.

## Coding Guidelines

- Use functional React components and hooks.
- Keep it small: no state manager, router or animation library. Animations are plain CSS and respect `prefers-reduced-motion`.
- The UI only consumes the `Wrapped` object; it does not call GitHub itself.
- Never put tokens, secrets or personal data in the repository.

## Commit Messages

We prefer **Conventional Commits**.

Examples:
-   `feat: add a quiet-year slide`
-   `fix: handle GitHub rate-limit reset time`
-   `style: tighten slide spacing on small screens`
-   `docs: update contributing guidelines`
