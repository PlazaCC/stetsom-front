# Sonar baseline: Stetsom Frontend

> Analysis date: 2026-12-08T20:12:08+0000. Snapshot retrieved 2026-12-08T20:18:26.983Z. This is a local SonarQube Community Build analysis; it does not run in GitHub Actions.

Analysis ID: `3d90f4c7-9601-4742-bc6a-3d577a203177`. Input fingerprint: `1c4fb28bdca5fdd49d476c247c71a1b8e19f0a9987160c1d0fc7b6d69cea4db4`.

## Quality summary

| Measure | Baseline | Target / interpretation |
| --- | ---: | --- |
| Files | 416 | Production source files in the configured Sonar scope |
| Lines of code | 52,142 | Non-comment, non-blank lines |
| Open findings | 0 | Review and fix with behavior-preserving evidence |
| Bugs | 0 | Required: zero open |
| Vulnerabilities | 0 | Required: zero open |
| Code smells | 0 | Required: zero open; do not suppress rules to improve the badge |
| Security rating | A | Required: A |
| Reliability rating | A | Required: A |
| Maintainability rating | A | Required: A |
| Duplicated lines | 1.4% (784 lines) | Required: below 3% overall |
| Sonar coverage | 81% (Sonar aggregate from LCOV) | Required: at least 80% per repository with measured LCOV |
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

Sonar's aggregate coverage metric, calculated from the generated LCOV report, is 81%; the target remains at least 80%. Vitest line coverage is reported separately in the coverage command output. See the [Sonar setup](../SONAR_LOCAL.md) and [quality targets](../QUALITY_SONAR.md).
