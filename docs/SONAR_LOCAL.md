# SonarQube local

Run `pnpm sonar` from this repository root to run the frontend test suite with coverage, start the local SonarQube instance if needed, scan only this repo, and refresh its snapshot, summary, findings, badges, and README references. It exits with a failure status if tests, the 80% line threshold, or the Sonar Quality Gate fail. The API has its own `pnpm sonar` command and independent artifacts. `pnpm sonar:check` is a fast, offline consistency check for this repository. `node scripts/sonar.mjs --skip-scan` refreshes the snapshot from the running local Sonar instance without rerunning tests or rescanning.

Requirements: Node.js 20+ and Docker Desktop/Engine with Compose. The local Community Build dashboard is <http://localhost:9000>. No external Sonar account, GitHub Actions job, application/server environment variable, or deploy change is needed.

The runner stores credentials outside Git in `%LOCALAPPDATA%\stetsom-sonar\credentials.json` on Windows or `$XDG_STATE_HOME/stetsom-sonar/credentials.json` elsewhere. It initializes credentials on first use, keeps authentication bypassed for this loopback-only local instance, and never prints secrets. Scan logs and raw reports stay ignored under `.sonar-local/reports/`. Each scan generates `sonar-baseline.json`, `SONAR_SUMMARY.md`, `SONAR_ISSUES.md`, SVG files under `docs/quality/badges/`, and README links to those SVGs. All displayed metrics come from local Sonar output; do not edit them manually.

`pnpm sonar:check` checks generated artifacts only. It does not start Docker, contact SonarQube, run tests, or scan.

The full `pnpm sonar` run generates fresh `coverage/lcov.info` before analysis. A Sonar value of 0% without that report means coverage has not been measured. `sonar.scm.disabled=true` avoids missing-blame warnings for the intentionally uncommitted local workspace; SCM annotations and automatic issue assignment are unavailable, and new-code detection falls back to analysis dates. See [local quality targets](QUALITY_SONAR.md) before interpreting the baseline.

## Security analysis limits

The dashboard's “Limited security analysis” notice is an edition-level SonarQube Community Build notice. There is no supported `sonar-project.properties` setting to hide it per project, so do not add guessed Sonar properties or patch the dashboard assets to conceal it. A Security A rating describes findings from the rules available in this Community Build; it is not proof that injection vulnerabilities were checked.

For an optional local supplement, install Semgrep OSS and run `semgrep scan --config p/security-audit --metrics=off src/`. The CLI analyzes the code on this machine; the registry ruleset is fetched separately, while `--metrics=off` disables usage metrics. Community Edition is a pattern-based, single-file/function check and does not replace cross-file taint analysis. Keep the scan opt-in and local; do not add it to GitHub Actions. `pnpm audit --prod` can separately check dependency advisories, but it does not detect injection flaws in application code.
