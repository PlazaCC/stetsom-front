---
description: 'Use when running local Sonar, reviewing frontend/CMS findings, changing quality snapshots, or updating the pre-commit quality check. Covers local-only scans, metric badges, artifacts, CMS UX, localization, and safe finding triage.'
---

# Local Sonar and CMS Quality Workflow

1. During implementation, follow the project rules and [Sonar quality targets](../../docs/quality/sonar-quality-gate.json). Use `pnpm test -- <file>` for fast feedback. Review existing findings for the files you change.
2. When the implementation and review fixes are complete, run `pnpm test:coverage` in each affected repository. Check the tests, the 80% line threshold, and coverage of the changed behavior. Resolve failures before you scan.
3. Run `pnpm sonar` once per affected repository for the finished changes to code, tests, fixtures, dependencies, or analysis configuration. If fixes are needed, finish and validate them before the next scan. Use `pnpm sonar:check` for offline checks of the generated artifacts.


- Report the analysis ID, coverage, and Quality Gate. Use `node scripts/sonar-inputs.mjs` to check the working tree against the snapshot. If analysis fails to run, report the cause and the date of the last analysis.
- For read-only reviews, query the MCP with the project key from `sonar-project.properties` and check snapshot freshness offline. When MCP is unavailable, use `docs/quality/SONAR_SUMMARY.md` and `docs/quality/SONAR_ISSUES.md`.
- Pre-commit checks artifacts and warns when the staged snapshot does not match relevant staged inputs. Full scans run at implementation completion. Keep hooks offline and keep analysis local.


- Run the full analysis explicitly with `pnpm sonar` from the current repository root. It generates fresh LCOV by running this repository's coverage suite before scanning. Each repository owns its runner and configuration. Do not put a full scan, Docker startup, network access, or test suite in a commit hook or GitHub Actions.
- Each repository has an independent `pnpm sonar` runner, scanner configuration, Sonar project, and generated artifacts. Run it from the repository being checked; do not couple scans or outputs across repos.
- The full command regenerates LCOV, scans locally, and refreshes outputs even when the measured quality gate fails; it exits nonzero when tests, the 80% line threshold, or the Sonar Quality Gate fail.
- Keep `pnpm sonar:check` lightweight. It validates the committed Sonar configuration, JSON/Markdown baseline, and README badges without contacting Sonar or starting Docker.
- The local Sonar API output is the source for metric snapshots, summaries, findings, generated SVG badges, and README badge links. Do not edit measured values manually. Local displays must consume these generated artifacts.
- Keep credentials and raw API/scanner output under this repository's Git-ignored `.sonar-local/`. Never commit or print the token. Commit only the sanitized `docs/quality/SONAR_ISSUES.md`, `sonar-issues.json`, summary, and metrics snapshot so every coding agent can review the same evidence offline.
- Before editing a finding, read `docs/quality/SONAR_ISSUES.md` and `SONAR_SUMMARY.md`; use rule key, file and line to identify the concern, then confirm the live source because line numbers can become stale. Validate the completed fixes through the sequence above. Never hand-edit measured findings or badges.
- Read `docs/quality/sonar-quality-gate.json` for required repository targets: Security/Reliability/Maintainability A, zero open bugs/vulnerabilities/code smells, at least 80% measured LCOV, and duplication below 3%. Treat the current gate as unmet until a fresh analysis proves otherwise.
- Security Hotspots are deprecated in the current Community Build; do not track the retired Hotspot review metric. Continue resolving Sonar security issues and vulnerabilities that the edition reports.
- A Sonar coverage value of 0% without `coverage/lcov.info` means coverage was not measured. Do not claim a coverage target is met until valid LCOV is generated from tests.
- Use the Sonar `Sonar way` profile as a review baseline. Do not mechanically change CMS behavior to clear findings or add broad suppressions to reduce counts.
- Treat the dashboard's “Limited security analysis” banner as an edition-level limitation: no supported project property hides it. Do not add guessed properties or alter server UI assets. A Security A rating is bounded by Community Build's available rules and does not prove injection/taint vulnerabilities were checked.
- When additional local injection checks are needed, Semgrep OSS may be run optionally with `semgrep scan --config p/security-audit --metrics=off src/`; it is local and supplementary, with single-file/function analysis limits. Do not add it to GitHub Actions or describe it as equivalent to cross-file taint analysis.
- Keep the CMS interface in Brazilian Portuguese. Public site copy uses the existing `next-intl` workflow; never move CMS labels into public-site translation catalogs as part of unrelated cleanup.
- Preserve CMS create/edit/publish behavior, authorization, API contracts, environment requirements, and the partner map/geodata flow. Add regression evidence before behavior-affecting refactors.
- Keep tests lean and deterministic: cover business rules, validation, authorization, API contracts, localized content, publishing, imports and partner/geodata behavior; avoid tests of generated code, framework internals, or snapshots with little behavioral value. Preserve the full existing behavior while improving coverage.
