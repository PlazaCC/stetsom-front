---
description: 'Use when running local Sonar, reviewing frontend/CMS findings, changing quality snapshots, or updating the pre-commit quality check. Covers local-only scans, metric badges, artifacts, CMS UX, localization, and safe finding triage.'
---

# Local Sonar and CMS Quality Workflow

- Run the full analysis explicitly with `pnpm sonar` from the current repository root. Each repository owns its runner and configuration. Do not put a full scan, Docker startup, network access, or test suite in a commit hook or GitHub Actions.
- Keep `pnpm sonar:check` lightweight. It validates the committed Sonar configuration, JSON/Markdown baseline, and README badges without contacting Sonar or starting Docker.
- Refresh snapshots and README badges only from the local Sonar API through `pnpm sonar`. Do not edit measured values manually.
- Keep credentials and raw API/scanner output under this repository's Git-ignored `.sonar-local/`. Never commit or print the token. Commit only the sanitized `docs/quality/SONAR_ISSUES.md`, `sonar-issues.json`, summary, and metrics snapshot so every coding agent can review the same evidence offline.
- Before editing a finding, read `docs/quality/SONAR_ISSUES.md` and `SONAR_SUMMARY.md`; use rule key, file and line to identify the concern, then confirm the live source because line numbers can become stale. After fixes, run `pnpm sonar` and review the regenerated report. Never hand-edit measured findings or badges.
- Read `docs/quality/sonar-quality-gate.json` for required repository targets: Security/Reliability/Maintainability A, zero open bugs/vulnerabilities/code smells, at least 80% measured LCOV, duplication below 3%, and all security hotspots reviewed. Treat the current gate as unmet until a fresh analysis proves otherwise.
- A Sonar coverage value of 0% without `coverage/lcov.info` means coverage was not measured. Do not claim a coverage target is met until valid LCOV is generated from tests.
- Use the Sonar `Sonar way` profile as a review baseline. Do not mechanically change CMS behavior to clear findings or add broad suppressions to reduce counts.
- Keep the CMS interface in Brazilian Portuguese. Public site copy uses the existing `next-intl` workflow; never move CMS labels into public-site translation catalogs as part of unrelated cleanup.
- Preserve CMS create/edit/publish behavior, authorization, API contracts, environment requirements, and the partner map/geodata flow. Add regression evidence before behavior-affecting refactors.
- Keep tests lean and deterministic: cover business rules, validation, authorization, API contracts, localized content, publishing, imports and partner/geodata behavior; avoid tests of generated code, framework internals, or snapshots with little behavioral value. Preserve the full existing behavior while improving coverage.
