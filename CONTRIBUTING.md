# Contributing to GitWrapped 2025

First off, thank you for considering contributing to GitWrapped 2025! We are thrilled to have you here. Whether you're fixing a bug, improving the "Cyberpunk/Neon" aesthetic, or optimizing our backend performance, your help is essential.

## 🤝 Welcome

We want to make contributing to this project as easy and transparent as possible, whether it's:

- Reporting a bug
- Discussing the current state of the code
- Submitting a fix
- Proposing new features

## 🐞 Reporting Issues

We use GitHub issues to track public bugs and feature requests.

1.  **Check existing issues:** Before submitting a new one, please search the open issues to see if your bug or feature has already been reported.
2.  **Be descriptive:** If you find a bug, please create a new issue and include:
    - A clear, descriptive title.
    - Steps to reproduce the issue.
    - Screenshots or screen recordings (highly encouraged for UI glitches).
    - Environment details (OS, Browser, etc.).

## 🔒 SECURITY POLICY

> [!IMPORTANT]
> **DO NOT REPORT SECURITY VULNERABILITIES VIA PUBLIC GITHUB ISSUES.**

If you discover a security vulnerability, please disclose it responsibly by contacting the maintainers privately. You can reach us via **private email or direct message**.

We take security seriously, especially given that we handle GitHub user data. Please allow us time to investigate and patch the vulnerability before making it public.

## 💻 Local Development Setup

To get started with GitWrapped 2025 locally, ensure you have the following prerequisites:

-   **Go 1.25+**
-   **Node.js 18+**
-   **Redis** (running locally or accessible via URL)

### Setup Steps

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/EmirhanSevmez/GitWrapper.git
    cd GitWrapper
    ```

2.  **Backend Setup:**
    -   Navigate to the backend directory.
    -   Create a `.env` file based on the example (ensure you set `GITHUB_TOKEN` and `REDIS_URL`).
    -   Install dependencies and run:
        ```bash
        go mod download
        go run main.go
        ```

3.  **Frontend Setup:**
    -   Navigate to the frontend directory.
    -   Create a `.env` file (ensure `VITE_API_URL` is set).
    -   Install dependencies and start the dev server:
        ```bash
        npm install
        npm run dev
        ```

## 🔀 Pull Request Process

We follow a standard Fork -> Branch -> PR workflow.

1.  **Fork** the repository to your own GitHub account.
2.  **Clone** your fork locally.
3.  **Create a new branch** for your work. Use a descriptive name:
    -   `feat/new-feature`
    -   `fix/bug-name`
    -   `docs/update-readme`
4.  **Make your changes.**
5.  **Push** your branch to your fork.
6.  **Submit a Pull Request** to the `main` branch of the original repository.

Please ensure your PR description clearly explains the changes and links to any relevant issues.

## 📏 Coding Guidelines

### Go (Backend)
-   **Formatting:** Always run `gofmt` before committing.
-   **Security:** Pay strict attention to input validation. We rely on rate limiting and validation to keep the service secure.
-   **Performance:** Keep an eye on allocations. We use Fiber for speed.

### React (Frontend)
-   **Components:** Use **Functional Components** and **Hooks**.
-   **Aesthetic:** Maintain the **Cyberpunk/Neon** visual theme.
    -   Use `Framer Motion` for animations.
    -   Ensure UI elements fit the established color palette and "vibe".

## 💬 Commit Messages

We prefer **Conventional Commits** to keep our history clean and readable.

Examples:
-   `feat: add new roast generator logic`
-   `fix: resolve redis connection timeout`
-   `style: update neon glow on buttons`
-   `docs: update contributing guidelines`

---

Thank you for contributing to GitWrapped 2025! 🚀
