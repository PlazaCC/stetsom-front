# Sonar quality targets and adoption

This policy applies to `stetsom-api` and `stetsom-front`. It separates measurable targets from the current baseline, so the Sonar 0% shown without an LCOV report is not mistaken for measured test coverage or a quality pass.

## Rule set

- Start with the built-in Sonar `Sonar way` quality profiles for TypeScript/JavaScript and the detected CSS/JSON languages.
- Keep API tests classified as tests. Exclude generated frontend Orval endpoint/model files from findings, duplication, and coverage; generated output is not a substitute for reviewing its source contract.
- Do not suppress a rule globally to make the dashboard green. A suppression must be narrow, justified next to the code, and reviewed with the same care as a code change.
- Review security hotspots explicitly. A hotspot is a prompt for human review, not a confirmed vulnerability.
- Do not turn the first legacy scan into a release gate. Triage existing findings first, record accepted baseline debt, then enforce targets on changed/new code.

## Required enterprise targets

| Measure | Target | Adoption rule |
|---|---:|---|
| Security, Reliability, Maintainability | A | Apply to overall code after the existing baseline is cleaned; do not hide legacy findings with exclusions. |
| Unit/integration coverage | At least 80% in each repository | Produce and import valid LCOV. Keep a small, fast suite focused on business rules, validation, authorization, localization, publishing and partner/map contracts; exclude generated code and non-executable assets only. |
| Duplication | Below 3% | Measure overall code; review repeated domain/UI patterns without extracting abstractions that obscure behavior. |
| Bugs, vulnerabilities, code smells | 0 open | Resolve all findings with regression evidence; do not suppress findings to improve the gate. |
| Security hotspots | 100% reviewed | Review every hotspot and retain its disposition in the local report. |
| Validation | Existing checks remain green | Keep API contract checks, typechecks, lint, builds, map/geodata checks, and deployment validation authoritative for behavior. |

These requirements are stored in `docs/quality/sonar-quality-gate.json` in each repository. They are not yet enforced by the running local server: the current baseline has no LCOV and open findings. Do not claim the gate is met until a fresh Sonar analysis reports all target values. Sonar remains local only; GitHub Actions do not run Sonar.

## Safe adoption sequence

1. Capture a reproducible local Sonar baseline and save the raw report/logs as local artifacts.
2. Add or improve tests and LCOV instrumentation without changing runtime/server environment requirements.
3. Verify critical flows before refactoring: CMS create/edit/publish, authentication, API/OpenAPI contracts, locale routing/content, partner map, geodata artifact generation and deployment rollback.
4. Fix findings in small behavior-preserving changes; re-run existing checks and compare Sonar measures after each layer.
5. Consider a CI gate only after the team explicitly accepts the runtime/cost and has a stable baseline. This local-only setup intentionally does not modify Actions.
