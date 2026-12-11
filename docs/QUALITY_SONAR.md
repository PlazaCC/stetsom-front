# Sonar quality targets and adoption

This policy defines the local quality targets for `stetsom-api` and `stetsom-front`. Current metrics and findings live in this repository's generated [Sonar summary](./quality/SONAR_SUMMARY.md) and [issue report](./quality/SONAR_ISSUES.md); refresh them with `pnpm sonar` instead of editing values here.

## Rule set

- Start with the built-in Sonar `Sonar way` quality profiles for TypeScript/JavaScript and the detected CSS/JSON languages.
- Keep API tests classified as tests. Exclude generated frontend Orval endpoint/model files from findings, duplication, and coverage; generated output is not a substitute for reviewing its source contract.
- Do not suppress a rule globally to make the dashboard green. A suppression must be narrow, justified next to the code, and reviewed with the same care as a code change.
- Security Hotspots are deprecated in the current Community Build and are not a local gate target. Continue resolving security issues and vulnerabilities reported by Sonar.
- Do not turn the first legacy scan into a release gate. Triage existing findings first, record accepted baseline debt, then enforce targets on changed/new code.

## Required enterprise targets

| Measure | Target | Adoption rule |
|---|---:|---|
| Security, Reliability, Maintainability | A | Apply to overall code after the existing baseline is cleaned; do not hide legacy findings with exclusions. |
| Unit/integration coverage | At least 80% in each repository | Produce and import valid LCOV. Keep a small, fast suite focused on business rules, validation, authorization, localization, publishing and partner/map contracts; exclude generated code and non-executable assets only. |
| Duplication | Below 3% | Measure overall code; review repeated domain/UI patterns without extracting abstractions that obscure behavior. |
| Bugs, vulnerabilities, code smells | 0 open | Resolve all findings with regression evidence; do not suppress findings to improve the gate. |
| Validation | Existing checks remain green | Keep API contract checks, typechecks, lint, builds, map/geodata checks, and deployment validation authoritative for behavior. |

These requirements are stored in `docs/quality/sonar-quality-gate.json` in each repository. Sonar stays local: `pnpm sonar` updates snapshots, summaries, findings, SVG badges, and README links; lightweight `pnpm sonar:check` verifies those outputs. GitHub Actions do not run the Sonar suite or spend workflow time on it.

## Safe adoption sequence

1. Capture a reproducible local Sonar baseline and save the raw report/logs as local artifacts.
2. Add or improve tests and LCOV instrumentation without changing runtime/server environment requirements.
3. Verify critical flows before refactoring: CMS create/edit/publish, authentication, API/OpenAPI contracts, locale routing/content, partner map, geodata artifact generation and deployment rollback.
4. Fix findings in small behavior-preserving changes; re-run existing checks and compare Sonar measures after each layer.
5. Keep the scan and its metrics local; use existing lightweight hooks to check generated artifacts without starting Docker or rescanning.
