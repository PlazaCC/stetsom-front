---
name: coverage-tranche
description: Use for a focused multi-file CMS/frontend test coverage push toward full executable-code coverage. Prioritizes editor-visible behavior, localized forms, deterministic tests, and fast local feedback.
---

# Frontend and CMS Coverage Tranche

Use this workflow when adding tests to raise coverage or close a local Sonar coverage gap.

1. Read `AGENTS.md`, test/CMS rules, `docs/quality/SONAR_SUMMARY.md`, `sonar-baseline.json`, and `sonar-issues.json`. Separate issue remediation from coverage; use `metrics.coverage` as the Sonar gate value and `line_coverage` / `branch_coverage` as diagnostics.
2. Use latest `coverage/lcov.info` as the file/line/branch map: rank Sonar-in-scope production files by uncovered executable lines (`LF-LH`) and `BRDA` branches, then editor/public-user impact, business risk, reuse, and testability. Confirm paths against `sonar-project.properties`; excluded/generated Orval files do not move Sonar coverage. Never infer a passing Sonar gate from Vitest line coverage alone.
   Coverage targets are executable TypeScript behavior. Ignore CSS/Tailwind, static markup/copy, translation dictionaries, and assets as coverage candidates; retain their separate static analysis. Cover locale selection, fallback, validation, and preservation logic where those paths execute.
3. For unfamiliar or central CMS/site flows, query a recent Graphify graph to trace routes, shared components, and utilities (`query`, `explain`, `path`). Use graph reach to group related behavior, then verify candidates against source and API contracts; stale graph data is optional context.
4. Build a tranche of roughly 5–10 related modules or one complete CMS workflow before the next global measurement. The objective is 100% meaningful executable-code coverage; the configured 80% gate remains a floor. Prefer pure helpers/state transitions and user-visible React behavior; keep components server-first and mock only external boundaries.
5. Add representative success, validation/error, localization, accessibility, and side-effect cases that protect behavior. Keep locale selection shared across related fields. Do not chase individual lines, snapshot whole screens, assert internals, or duplicate lower-layer coverage.
6. Run focused Vitest files while developing. If the user has deferred the slow Sonar scan, do not run it; use `pnpm test:coverage` once after several related batches to refresh LCOV. Otherwise run `pnpm sonar` once for the tranche. Never run both full coverage and Sonar back-to-back without a specific reason.

## Cost and Runtime

- Keep tests deterministic and quick: no real API, database, Docker, sleeps, real-time waiting, or full Next.js server boot. Use fake timers only for actual timed behavior, then restore them.
- Keep the configured 80% line threshold and Sonar aggregate target. Treat line/branch LCOV and Sonar aggregate coverage as separate evidence; report both after a global measurement.
- Do not add the full suite, `pnpm test:coverage`, `pnpm sonar`, or Docker startup to GitHub Actions or commit hooks. `pnpm sonar:check` is the hook-safe offline consistency check.
- Do not lower thresholds, suppress production code, or exclude executable code to make a percentage pass. Exclude generated Orval code only.
