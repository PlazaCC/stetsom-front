# SonarQube local

## Agent MCP and analysis freshness

Run `pnpm sonar:up` to start or reuse the shared local SonarQube instance. This command starts only SonarQube and PostgreSQL. Both repositories use the existing `stetsom-api` Compose project, network, and data volumes. The frontend uses its own equivalent Compose file when the API checkout is absent.

1. In the local SonarQube dashboard, create a non-admin user for MCP. Give the user Browse access to the two Stetsom projects if those projects require it.
2. Create a **User Token** under that user's security settings. Give the MCP user only the access needed to read these projects. Save the token in `%LOCALAPPDATA%/stetsom-sonar/mcp-token` on Windows or `${XDG_STATE_HOME:-$HOME/.local/state}/stetsom-sonar/mcp-token` elsewhere. Alternatively, set `STETSOM_SONAR_MCP_TOKEN` in the agent client's environment.
3. Open the repository as a trusted workspace. Codex reads `.codex/config.toml`. Claude Code and Copilot can use the workspace `.mcp.json`. In Claude Code, approve `sonar-local` when the project server prompt appears. If the editor uses `.vscode/mcp.json`, add `sonar-local` under `servers` with type `stdio`, command `node`, arguments `["scripts/sonar-mcp.mjs"]`, and `cwd` set to the workspace folder. Enable one Sonar entry per client.
4. Ask for the Quality Gate and open issues for the key in `sonar-project.properties`. The launcher uses the local Docker network and enables only read tools. When MCP is unavailable, read the generated reports under `docs/quality/`.

Use `node scripts/sonar-inputs.mjs` to check whether the snapshot corresponds to the working tree. The hook uses `--staged` and warns on a mismatch. After a completed scan, the snapshot records the analysis ID and input fingerprint. A refresh with `--skip-scan` can reuse that fingerprint only for the same analysis ID.

The two runners share a lock during analysis. If the process was terminated before it could release the lock, verify the process ID in `scan.lock` under the same state directory before removing the file. Additional gate conditions on the server produce a diagnostic. The runner keeps those conditions in place.



Run `pnpm sonar` from this repository root to run the frontend test suite with coverage, start the local SonarQube instance if needed, scan only this repo, and refresh its snapshot, summary, findings, badges, and README references. It exits with a failure status if tests, the 80% line threshold, or the Sonar Quality Gate fail. The API has its own `pnpm sonar` command and independent artifacts. `pnpm sonar:check` is a fast, offline consistency check for this repository. `node scripts/sonar.mjs --skip-scan` refreshes the snapshot from the running local Sonar instance without rerunning tests or rescanning.

Requirements: Node.js 20+ and Docker Desktop/Engine with Compose. The local Community Build dashboard is <http://localhost:9000>. No external Sonar account, GitHub Actions job, application/server environment variable, or deploy change is needed.

The runner stores its admin credentials outside Git in `%LOCALAPPDATA%\stetsom-sonar\credentials.json` on Windows or `$XDG_STATE_HOME/stetsom-sonar/credentials.json` elsewhere. Per-project badge tokens and raw reports stay ignored under `.sonar-local/`; secrets are never printed. Each run saves the official SonarQube SVG badge responses under `docs/quality/badges/`, then updates the README to use those snapshots and the generated metrics. This keeps the committed README free of `localhost` URLs and badge tokens while preserving Sonar's official badge design. The badges expose the displayed metrics as public README content.

`pnpm sonar:check` checks generated artifacts only. It does not start Docker, contact SonarQube, run tests, or scan.

The full `pnpm sonar` run generates fresh `coverage/lcov.info` before analysis. A Sonar value of 0% without that report means coverage has not been measured. `sonar.scm.disabled=true` avoids missing-blame warnings for the intentionally uncommitted local workspace; SCM annotations and automatic issue assignment are unavailable, and new-code detection falls back to analysis dates. See [local quality targets](QUALITY_SONAR.md) before interpreting the baseline.

## Security analysis limits

The dashboard's “Limited security analysis” notice is an edition-level SonarQube Community Build notice. There is no supported `sonar-project.properties` setting to hide it per project, so do not add guessed Sonar properties or patch the dashboard assets to conceal it. A Security A rating describes findings from the rules available in this Community Build; it is not proof that injection vulnerabilities were checked.

For an optional local supplement, install Semgrep OSS and run `semgrep scan --config p/security-audit --metrics=off src/`. The CLI analyzes the code on this machine; the registry ruleset is fetched separately, while `--metrics=off` disables usage metrics. Community Edition is a pattern-based, single-file/function check and does not replace cross-file taint analysis. Keep the scan opt-in and local; do not add it to GitHub Actions. `pnpm audit --prod` can separately check dependency advisories, but it does not detect injection flaws in application code.
