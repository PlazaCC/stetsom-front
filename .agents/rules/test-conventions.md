---
description: 'Use when adding or running tests. Covers concise, fast Vitest and Testing Library tests, CMS behavior coverage, LCOV, and the 80 percent threshold.'
applyTo: 'src/**/*.test.{ts,tsx}'
---

# Test Conventions

- Run focused files with `pnpm test -- <file>`. For this coverage push, aim for 100% meaningful executable-code coverage while preserving the configured 80% gate as the minimum. When the user defers Sonar, use `pnpm test:coverage` after a substantial batch and do not run Sonar until requested.
- Assert the fewest observable outcomes that protect editor/user behavior: representative success, validation/error boundaries, localization, accessibility, and required side effects. Avoid a test per line, snapshots, internal assertions, and duplicate layer coverage.
- Coverage measures executable TypeScript behavior only. Do not count CSS/Tailwind, static markup, literal copy, locale dictionaries, or assets as coverage work; keep Sonar's static analysis separate so real CSS quality issues remain visible. Test i18n control flow (locale selection, fallback, validation, and preserving translations), not every string.
- Use React Testing Library and `userEvent` for UI behavior. Mock only external boundaries (API hooks, browser APIs, uploads); disable query retries and reset mocks.
- For translated form groups, verify one shared locale selection updates related fields, preserves other translations, and surfaces missing/invalid values on that locale.
- Keep tests deterministic and fast: no live API, database, Docker, sleeps, or full Next.js boot. Use fake timers only for actual timed behavior; keep bounded workers and per-file isolation.
- Read the latest Sonar summary and metric snapshot, then use `coverage/lcov.info` (`SF/LF/LH/DA/BRDA`) to rank scanner-in-scope files by uncovered lines and branches. Check `sonar-project.properties`; generated/excluded Orval files cannot raise the Sonar gate.
- Use `metrics.coverage` as the Sonar gate value; track `line_coverage` and `branch_coverage` as diagnostics. The Vitest 80% line threshold does not guarantee that Sonar's combined coverage gate passes.
- For unfamiliar or central CMS/site flows, query a recent Graphify graph to trace routes, shared components, and utilities. Combine graph reach with uncovered executable lines/branches and user/business risk; verify candidates against source and API contracts.
- Build tranches of roughly 5–10 related modules or one complete workflow before one global coverage measurement. Run focused tests while developing; never rerun global coverage after each small edit. When requested, prefer `pnpm test:coverage` over the slower full Sonar scan.
- Keep the configured 80% line threshold. Do not lower it or exclude production code; exclude generated Orval files and non-executable assets only. Report Vitest line and Sonar aggregate coverage separately.
- Full tests, coverage, and Sonar stay local. Do not add them to GitHub Actions or commit hooks; hooks may run only the lightweight `pnpm sonar:check`.
- For a multi-file coverage push, follow `.agents/skills/coverage-tranche/SKILL.md`.
- Keep the `vmThreads` pool enabled for jsdom so DOM environments are reused without dropping per-file isolation.

## Test runtime target

- Keep the full local `pnpm test` feedback loop at or below **60 seconds** on a warm developer workstation. This is a project target, not a universal industry limit: industry guidance emphasizes fast, deterministic feedback and small, isolated tests rather than one fixed duration for every repository. See [Software Engineering at Google: Designing a Test Suite](https://abseil.io/resources/swe-book/html/ch11.html) and [Google Testing Blog: Just Say No to More End-to-End Tests](https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html).
- Baseline measured **2026-12-03** on the current workstation: **18.46 s wall clock** (`pnpm test`, 186 files / 621 tests); Vitest reported **16.46 s**. Wall time includes package-manager startup and is the number to compare against the target.
- Measure with `Measure-Command { pnpm test }` in PowerShell. Exclude dependency installation, lint, typecheck, coverage, builds, and Sonar scans from this test-suite target. If repeated warm runs exceed 60 seconds, profile the slow files and preserve deterministic coverage while reducing avoidable setup and per-file overhead.
