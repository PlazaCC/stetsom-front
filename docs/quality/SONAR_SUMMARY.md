# Sonar baseline: Stetsom Frontend

> Analysis date: 2026-12-06T15:47:45+0000. Snapshot retrieved 2026-12-06T15:53:42.084Z. This is a local SonarQube Community Build analysis; it does not run in GitHub Actions.

Analysis ID: `df894965-72f8-4b32-9c00-3baab0611641`. Input fingerprint: `808e75ce5ba133ad74b6531d4c5cd0a0716d263ed7284aa4fc6afddcd0e66936`.

## Quality summary

| Measure | Baseline | Target / interpretation |
| --- | ---: | --- |
| Files | 393 | Production source files in the configured Sonar scope |
| Lines of code | 44,561 | Non-comment, non-blank lines |
| Open findings | 0 | Review and fix with behavior-preserving evidence |
| Bugs | 0 | Required: zero open |
| Vulnerabilities | 0 | Required: zero open |
| Code smells | 0 | Required: zero open; do not suppress rules to improve the badge |
| Security rating | A | Required: A |
| Reliability rating | A | Required: A |
| Maintainability rating | A | Required: A |
| Duplicated lines | 1.0% (493 lines) | Required: below 3% overall |
| Sonar coverage | 81.2% (Sonar aggregate from LCOV) | Required: at least 80% per repository with measured LCOV |
| Quality Gate | OK | Targets in the local enterprise policy |

## Finding breakdown

| Type | Count |
| --- | ---: |
| Bugs | 0 |
| Vulnerabilities | 0 |
| Code smells | 0 |

| Severity | Count |
| --- | ---: |
| Blocker | 0 |
| Critical | 0 |
| Major | 0 |
| Minor | 0 |

## Reproduce and inspect

Run `pnpm sonar` from this repository root to refresh its snapshot, summary, findings, official Sonar SVG badge snapshots, and README links from local Sonar output. Sonar issues and scanner logs stay under ignored `.sonar-local/reports/`; the dashboard is <http://localhost:9000>.

Sonar's aggregate coverage metric, calculated from the generated LCOV report, is 81.2%; the target remains at least 80%. Vitest line coverage is reported separately in the coverage command output. See the [Sonar setup](../SONAR_LOCAL.md) and [quality targets](../QUALITY_SONAR.md).
