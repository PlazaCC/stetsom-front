# Sonar baseline: Stetsom Frontend

> Analysis date: 2026-12-03T06:50:11+0000. Snapshot retrieved 2026-12-03T07:01:35.393Z. This is a local SonarQube Community Build analysis; it does not run in GitHub Actions.

## Quality summary

| Measure | Baseline | Target / interpretation |
| --- | ---: | --- |
| Files | 394 | Production source files in the configured Sonar scope |
| Lines of code | 43,053 | Non-comment, non-blank lines |
| Open findings | 61 | Review and fix with behavior-preserving evidence |
| Bugs | 8 | Required: zero open |
| Vulnerabilities | 2 | Required: zero open |
| Code smells | 51 | Required: zero open; do not suppress rules to improve the badge |
| Security hotspots | 0 | Review 100% of hotspots when present |
| Security rating | D | Required: A |
| Reliability rating | D | Required: A |
| Maintainability rating | A | Required: A |
| Duplicated lines | 1.2% (571 lines) | Required: below 3% overall |
| Test coverage | Unmeasured (LCOV absent; Sonar displays 0%) | Required: at least 80% per repository with measured LCOV |
| Quality Gate | ERROR | Targets in the local enterprise policy |

## Finding breakdown

| Type | Count |
| --- | ---: |
| Bugs | 8 |
| Vulnerabilities | 2 |
| Code smells | 51 |

| Severity | Count |
| --- | ---: |
| Blocker | 0 |
| Critical | 2 |
| Major | 58 |
| Minor | 1 |

## Reproduce and inspect

Run `pnpm sonar` from this repository root to refresh this snapshot and README badges. The full issue list and scanner logs are kept locally under `.sonar-local/reports/`; the local dashboard is <http://localhost:9000>.

Coverage currently has no LCOV input. Sonar's 0% value is therefore not measured test coverage and does not establish whether the 80% target is met. See the [Sonar setup](../SONAR_LOCAL.md) and [quality targets](../QUALITY_SONAR.md).
