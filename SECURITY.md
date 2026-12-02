# Security Policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

Use GitHub's private vulnerability reporting instead: open the repository's **Security** tab, choose **Report a vulnerability**, and describe the issue with steps to reproduce.

The report will be acknowledged, investigated and fixed before any public disclosure.

## Scope

The server function in `api/wrapped.js` holds a GitHub token in an environment variable (`GITHUB_TOKEN`). Anything that could expose that token, or let a visitor read non-public data through the app, is in scope.
