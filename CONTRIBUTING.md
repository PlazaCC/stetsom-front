# Contributing

This repository contains the Stetsom website and CMS. The internal team maintains it; report bugs through GitHub Issues and security issues through [SECURITY.md](./SECURITY.md).

## Workflow

- Use `develop` for normal work. Changes to `main` go through a release pull request; hotfixes start from `main` and are merged back to `develop` after release.
- Before editing, read `AGENTS.md` and the relevant `.agents/rules/`.
- Keep API contracts sourced from `stetsom-api`; regenerate frontend clients with `pnpm api:generate` after contract changes.
- Update relevant documentation and test the changed flow.
- Use Conventional Commit prefixes such as `feat:`, `fix:`, `refactor:`, `docs:`, and `test:`. The local hook formats staged files and runs TypeScript checks.

The `develop` deployment uses its dedicated API and data. Pull request previews
from `develop` to `main` continue to use the develop environment. Production is
deployed only after the release pull request is reviewed and merged.

```mermaid
flowchart LR
    Dev[Developer] -->|work and push| Develop[develop]
    Develop -->|Vercel Preview| Preview[Site using develop API]
    Develop -->|open| ReleasePR[Release pull request]
    ReleasePR -->|runs checks| CI[GitHub Actions CI]
    ReleasePR -->|review and merge| Main[main]
    Main -->|Vercel Production| Production[Site using production API]
    Main -->|attempt fast-forward after release| Develop
```

## Checks

Run these from this repository before opening a pull request:

```bash
pnpm lint
pnpm tsc --noEmit
pnpm test
pnpm build
```

Open pull requests from `develop` to `main` for releases. Wait for CI and the
Vercel preview, review the deployed behavior, then merge using the repository's
release policy. CI checks typecheck, lint, and build for pull requests targeting
`develop` or `main`.

For a production hotfix, branch from `main`, review and merge the fix there,
then merge the resulting `main` changes back into `develop`. Normal feature
work and fixes should start from the current `develop` branch.

Pull requests should include a summary, validation results, and any deployment
or environment changes. Do not commit credentials, tokens, or local environment
files. See [Develop Environment Setup](./docs/DEPLOY-DEVELOP.md) for environment
variables and troubleshooting. To adapt the Stetsom TI repository to `homolog`,
follow [Optional staging](./docs/DEPLOY-DEVELOP.md#optional-staging).
