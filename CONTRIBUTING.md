# Contributing

Thank you for considering contributing to this project.

## Development Setup

```bash
pnpm install
pnpm dev
```

See [docs/development.md](./docs/development.md) for detailed setup instructions.

## Code Standards

### Commit Convention

This project enforces [Conventional Commits](https://www.conventionalcommits.org/).

```
<type>(<scope>): <subject>

<body>
```

**Types:** `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, `test`

**Scopes:** `backend`, `api`, `web`, `shared`, `deps`, `release`

**Examples:**

- `feat(web): add image upload progress bar`
- `fix(backend): handle null image description`
- `refactor(api): extract auth middleware`

### Pre-commit Hooks

Hooks run automatically on every commit:

- **Prettier** formats staged files
- **ESLint** lints staged files
- **commitlint** validates commit message

### Code Quality

All checks must pass before merging:

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
```

Coverage must remain at **100%** for all packages.

## Pull Request Process

1. Create a feature branch from `main`
2. Write your changes with tests
3. Ensure all checks pass
4. Open a PR against `main` using the PR template
5. Request review from a maintainer

## Questions?

Open a [Discussion](https://github.com/your-org/cloudflare-worker-unsplash-image-hub/discussions) or check the existing docs.
