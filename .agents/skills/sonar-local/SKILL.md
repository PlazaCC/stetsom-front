---
name: sonar-local
description: 'Run local SonarQube after implementation, check analysis freshness, or review local findings and Quality Gates through the Sonar MCP.'
---

# Local Sonar

Read `.agents/rules/sonar-workflow.md` from the repository root.

1. For implementation, run `pnpm sonar` once per affected repo after relevant changes. For read-only review, use the latest analysis and run `node scripts/sonar-inputs.mjs` to check freshness.
2. For live results, use the configured Sonar MCP. Pass the key from `sonar-project.properties` when the tool accepts it. For tools that omit the project field, use the workspace binding. Pass the snapshot's `analysisId` to the gate tool to verify that exact result. Project-level queries can show a newer analysis from a different checkout.
3. If the MCP is unavailable, read `docs/quality/SONAR_SUMMARY.md` and `docs/quality/SONAR_ISSUES.md`. Check each relevant finding against the current source.
4. Report the gate, coverage, analysis ID, and whether the snapshot matches the code under review. If analysis could not run, report the blocker and the last available analysis date.

