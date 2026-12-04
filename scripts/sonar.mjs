#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryPath = resolve(scriptDirectory, "..");
const repositoryPaths = [repositoryPath];
const composeFile = resolve(repositoryPath, "docker-compose.sonar.yml");
const localDirectory = resolve(repositoryPath, ".sonar-local");
const reportsDirectory = resolve(localDirectory, "reports");
const badgeTokensPath = resolve(localDirectory, "project-badge-tokens.json");
const localStateDirectory = process.env.LOCALAPPDATA ?? process.env.XDG_STATE_HOME ?? resolve(homedir(), ".local", "state");
const credentialsPath = resolve(localStateDirectory, "stetsom-sonar", "credentials.json");
const legacyCredentialsPath = resolve(localDirectory, "credentials.json");
const serverUrl = "http://localhost:9000";
const scannerImage = process.env.SONAR_SCANNER_IMAGE ?? "sonarsource/sonar-scanner-cli:latest";
const scannerCacheVolume = "stetsom-sonar-scanner-cache";
const metricKeys = [
  "ncloc",
  "lines",
  "files",
  "bugs",
  "vulnerabilities",
  "security_rating",
  "reliability_rating",
  "sqale_rating",
  "code_smells",
  "coverage",
  "line_coverage",
  "branch_coverage",
  "duplicated_lines_density",
  "duplicated_blocks",
  "duplicated_lines",
  "complexity",
  "cognitive_complexity",
  "sqale_index",
].join(",");

function parseArguments(argv) {
  const options = { skipScan: false, skipStart: false, check: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--check") options.check = true;
    else if (argument === "--skip-scan") options.skipScan = true;
    else if (argument === "--skip-start") options.skipStart = true;
    else throw new Error(`Unknown argument: ${argument}`);
  }
  return options;
}

function run(command, args, options = {}) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd ?? repositoryPath,
      stdio: options.stdio ?? "inherit",
      env: { ...process.env, COMPOSE_IGNORE_ORPHANS: "1" },
    });
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`${command} exited with code ${code ?? "unknown"}`));
    });
  });
}

function runCoverageSuite() {
  const vitestEntry = resolve(repositoryPath, "node_modules", "vitest", "vitest.mjs");
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [vitestEntry, "run", "--coverage"], {
      cwd: repositoryPath,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8");
      stream.on("data", (chunk) => {
        process.stdout.write(chunk);
        output += chunk;
      });
    }
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) {
        resolvePromise(true);
        return;
      }
      const testsPassed = /Test Files\s+\d+ passed \(\d+\)/.test(output) && /Tests\s+\d+ passed \(\d+\)/.test(output);
      if (testsPassed && output.includes("does not meet global threshold")) {
        console.warn("All tests passed, but the 80% line-coverage threshold is unmet; refreshing Sonar outputs with the measured LCOV.");
        resolvePromise(false);
        return;
      }
      reject(new Error(`Vitest coverage suite exited with code ${code ?? "unknown"}. Sonar scan was not run.`));
    });
  });
}

function runScanner(args, logPath) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn("docker", args, { cwd: repositoryPath, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
    const log = createWriteStream(logPath, { encoding: "utf8" });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8");
      stream.on("data", (chunk) => {
        process.stdout.write(chunk);
        log.write(chunk);
        output += chunk;
      });
    }
    child.once("error", (error) => {
      log.end();
      reject(error);
    });
    child.once("close", (code) => {
      log.end();
      if (code !== 0) reject(new Error(`Scanner exited with code ${code}. See ${logPath}`));
      else resolvePromise(output);
    });
  });
}

function measureValue(project, metric) {
  if (project.metrics) return Number(project.metrics[metric] ?? 0);
  return Number(project.measures.find((measure) => measure.metric === metric)?.value ?? 0);
}

function facetValues(project, facetName) {
  if (facetName === "severities" && project.issuesBySeverity) return project.issuesBySeverity;
  if (facetName === "types" && project.issuesByType) return project.issuesByType;
  const facet = project.issueFacets.find(({ property }) => property === facetName);
  return Object.fromEntries((facet?.values ?? []).map(({ val, count }) => [val.toLowerCase(), count]));
}

function getBadges(project) {
  const bugs = measureValue(project, "bugs");
  const vulnerabilities = measureValue(project, "vulnerabilities");
  const smells = measureValue(project, "code_smells");
  const duplication = measureValue(project, "duplicated_lines_density");
  const coverageMeasured = project.coverageMeasured ?? project.coverage?.measured ?? false;
  const gate = project.qualityGateStatus ?? "unknown";
  const security = ratingLabel(measureValue(project, "security_rating"));
  const reliability = ratingLabel(measureValue(project, "reliability_rating"));
  const maintainability = ratingLabel(measureValue(project, "sqale_rating"));
  return [
    { id: "sonar-quality-gate-status", label: "Quality Gate status", value: gate, metric: "alert_status", section: "header" },
    { id: "sonar-quality-gate", label: "Sonar Quality Gate", value: gate, badge: "quality_gate", section: "quality" },
    { id: "sonar-security-rating", label: "Sonar security", value: security, metric: "security_rating", section: "quality" },
    { id: "sonar-reliability-rating", label: "Sonar reliability", value: reliability, metric: "reliability_rating", section: "quality" },
    { id: "sonar-maintainability-rating", label: "Sonar maintainability", value: maintainability, metric: "sqale_rating", section: "quality" },
    { id: "sonar-bugs", label: "Sonar bugs", value: bugs, metric: "bugs", section: "quality" },
    { id: "sonar-vulnerabilities", label: "Sonar vulnerabilities", value: vulnerabilities, metric: "vulnerabilities", section: "quality" },
    { id: "sonar-code-smells", label: "Sonar code smells", value: smells, metric: "code_smells", section: "quality" },
    { id: "sonar-duplication", label: "Sonar duplication", value: `${duplication.toFixed(1)}%`, metric: "duplicated_lines_density", section: "quality" },
    { id: "sonar-coverage", label: "Sonar coverage", value: coverageMeasured ? `${measureValue(project, "coverage").toFixed(1)}%` : "unmeasured", metric: "coverage", section: "quality" },
  ];
}

function ratingLabel(value) {
  const rating = Math.round(value);
  return ["A", "B", "C", "D", "E"][rating - 1] ?? "n/a";
}

function makeReadmeBadges(project, snapshotLink, badges = getBadges(project)) {
  return badges
    .map(({ id, label, value }) => {
      const badgePath = `docs/quality/badges/${id}.svg`;
      return `[![${label}: ${value}](${badgePath})](${snapshotLink})`;
    })
    .join(" ");
}

async function downloadOfficialBadges(repositoryPath, project, badgeToken) {
  const badgesDirectory = resolve(repositoryPath, "docs/quality/badges");
  mkdirSync(badgesDirectory, { recursive: true });
  for (const badge of getBadges(project)) {
    const endpoint = badge.badge ?? "measure";
    const url = new URL(`/api/project_badges/${endpoint}`, serverUrl);
    url.searchParams.set("project", project.key);
    if (badge.metric) url.searchParams.set("metric", badge.metric);
    url.searchParams.set("token", badgeToken);
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    const contentType = response.headers.get("content-type") ?? "";
    if (!response.ok || !contentType.includes("image/svg+xml")) {
      throw new Error(`SonarQube could not generate the official ${badge.label} badge (HTTP ${response.status}).`);
    }
    const svg = await response.text();
    if (!svg.trimStart().startsWith("<svg") || svg.includes(badgeToken)) {
      throw new Error(`SonarQube returned an invalid or unsafe ${badge.label} badge.`);
    }
    writeFileSync(resolve(badgesDirectory, `${badge.id}.svg`), svg, "utf8");
  }
}

async function ensureProjectBadgeToken(project, credentials) {
  const badgeTokens = existsSync(badgeTokensPath) ? JSON.parse(readFileSync(badgeTokensPath, "utf8")) : {};
  if (badgeTokens[project.key]) return badgeTokens[project.key];
  const { token } = await sonarRequest(`/api/project_badges/token?project=${encodeURIComponent(project.key)}`, {
    user: "admin",
    password: credentials.password,
  });
  if (!token) throw new Error(`SonarQube did not return a badge token for ${project.key}.`);
  badgeTokens[project.key] = token;
  mkdirSync(localDirectory, { recursive: true });
  writeFileSync(badgeTokensPath, `${JSON.stringify(badgeTokens, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  return token;
}

function updateReadmeBadges(repositoryPath, project) {
  const readmePath = resolve(repositoryPath, "README.md");
  let readme = readFileSync(readmePath, "utf8");
  const link = "docs/quality/sonar-baseline.json";
  const badges = getBadges(project);
  readme = replaceReadmeBadge(readme, "<!-- sonar-metric:start -->", "<!-- sonar-metric:end -->", makeReadmeBadges(project, link, badges.filter(({ section }) => section === "header")), readmePath);
  readme = replaceReadmeBadge(readme, "<!-- sonar-quality-gate:start -->", "<!-- sonar-quality-gate:end -->", makeReadmeBadges(project, link, badges.filter(({ section }) => section === "quality")), readmePath);
  writeFileSync(readmePath, readme, "utf8");
}

function replaceReadmeBadge(readme, startMarker, endMarker, badge, readmePath) {
  const start = readme.indexOf(startMarker);
  const contentStart = start + startMarker.length;
  const end = readme.indexOf(endMarker, contentStart);
  if (start < 0 || end < contentStart) throw new Error(`Add the Sonar badge markers to ${readmePath} before scanning.`);
  const currentContent = readme.slice(contentStart, end);
  const leadingWhitespace = currentContent.match(/^\s*/u)?.[0] ?? "";
  const trailingWhitespace = currentContent.match(/\s*$/u)?.[0] ?? "";
  return `${readme.slice(0, contentStart)}${leadingWhitespace}${badge}${trailingWhitespace}${readme.slice(end)}`;
}

function readReadmeBadge(readme, startMarker, endMarker, readmePath) {
  const start = readme.indexOf(startMarker);
  const contentStart = start + startMarker.length;
  const end = readme.indexOf(endMarker, contentStart);
  if (start < 0 || end < contentStart) throw new Error(`Sonar badge markers are missing in ${readmePath}`);
  return readme.slice(contentStart, end).trim();
}

function runLightweightCheck() {
  for (const targetRepository of repositoryPaths) checkRepositoryArtifacts(targetRepository);
  console.log("Sonar lightweight check: configuration, summary, SVG badges, metric snapshot, and README values are consistent. No Docker or scan was run.");
}

function checkRepositoryArtifacts(repositoryPath) {
  const propertiesPath = resolve(repositoryPath, "sonar-project.properties");
  const snapshotPath = resolve(repositoryPath, "docs/quality/sonar-baseline.json");
  const summaryPath = resolve(repositoryPath, "docs/quality/SONAR_SUMMARY.md");
  const issuesPath = resolve(repositoryPath, "docs/quality/SONAR_ISSUES.md");
  const issuesJsonPath = resolve(repositoryPath, "docs/quality/sonar-issues.json");
  const policyPath = resolve(repositoryPath, "docs/quality/sonar-quality-gate.json");
  const readmePath = resolve(repositoryPath, "README.md");
  for (const path of [propertiesPath, snapshotPath, summaryPath, issuesPath, issuesJsonPath, policyPath, readmePath]) {
    if (!existsSync(path)) throw new Error(`Missing local Sonar artifact: ${path}`);
  }
  const projectKey = readProjectProperty(repositoryPath, "sonar.projectKey");
  const projectName = readProjectProperty(repositoryPath, "sonar.projectName");
  const policy = JSON.parse(readFileSync(policyPath, "utf8"));
  const snapshot = JSON.parse(readFileSync(snapshotPath, "utf8"));
  const issuesSnapshot = JSON.parse(readFileSync(issuesJsonPath, "utf8"));
  if (snapshot.key !== projectKey) throw new Error(`Sonar snapshot key mismatch in ${snapshotPath}`);
  if (snapshot.project !== projectName) throw new Error(`Sonar snapshot name mismatch; run pnpm sonar from either repository.`);
  if (issuesSnapshot.issues.length !== snapshot.openIssues || issuesSnapshot.key !== projectKey) throw new Error(`Sonar findings report is inconsistent with ${snapshotPath}.`);
  if (
    policy.targets.security !== "A" ||
    policy.targets.reliability !== "A" ||
    policy.targets.maintainability !== "A" ||
    policy.targets.openBugs !== 0 ||
    policy.targets.openVulnerabilities !== 0 ||
    policy.targets.openCodeSmells !== 0 ||
    policy.targets.coverage.minimum !== 80 ||
    policy.targets.duplication.maximum !== 3 ||
    !policy.targets.duplication.exclusive ||
    !policy.conditions.some((condition) => condition.metric === "coverage" && condition.operator === "LT" && condition.threshold === "80") ||
    !policy.conditions.some((condition) => condition.metric === "duplicated_lines_density" && condition.operator === "GT" && condition.threshold === "2.99")
  ) {
    throw new Error(`Enterprise Sonar targets are missing or inconsistent in ${policyPath}.`);
  }
  const readme = readFileSync(readmePath, "utf8");
  const badges = getBadges(snapshot);
  const gettingStartedPosition = readme.indexOf("## Getting Started");
  const codeQualityPosition = readme.indexOf("## Code Quality");
  if (
    gettingStartedPosition < 0 ||
    codeQualityPosition < 0 ||
    readme.indexOf("<!-- sonar-metric:start -->") > gettingStartedPosition ||
    readme.indexOf("<!-- sonar-quality-gate:start -->") < codeQualityPosition ||
    !/^[\t ]*<!-- sonar-metric:start -->[\t ]*$/mu.test(readme) ||
    !/^[\t ]*<!-- sonar-metric:end -->[\t ]*$/mu.test(readme) ||
    !/^[\t ]*<!-- sonar-quality-gate:start -->[\t ]*$/mu.test(readme) ||
    !/^[\t ]*<!-- sonar-quality-gate:end -->[\t ]*$/mu.test(readme)
  ) {
    throw new Error(`Sonar badge markers must stay on separate lines: coverage in the README header and Quality Gate under Code Quality (${readmePath}).`);
  }
  const actualMetricBadge = readReadmeBadge(readme, "<!-- sonar-metric:start -->", "<!-- sonar-metric:end -->", readmePath);
  const expectedMetricBadge = makeReadmeBadges(snapshot, "docs/quality/sonar-baseline.json", badges.filter(({ section }) => section === "header"));
  const actualQualityGateBadge = readReadmeBadge(readme, "<!-- sonar-quality-gate:start -->", "<!-- sonar-quality-gate:end -->", readmePath);
  const expectedQualityGateBadge = makeReadmeBadges(snapshot, "docs/quality/sonar-baseline.json", badges.filter(({ section }) => section === "quality"));
  if (actualMetricBadge !== expectedMetricBadge || actualQualityGateBadge !== expectedQualityGateBadge) {
    throw new Error(`Sonar badges are stale in ${readmePath}; run pnpm sonar.`);
  }
  const badgesDirectory = resolve(repositoryPath, "docs/quality/badges");
  for (const badge of getBadges(snapshot)) {
    const badgePath = resolve(badgesDirectory, `${badge.id}.svg`);
    const svg = existsSync(badgePath) ? readFileSync(badgePath, "utf8") : "";
    if (!svg.trimStart().startsWith("<svg") || svg.includes("localhost") || svg.includes("127.0.0.1") || /token=[^&\s"']+/iu.test(svg)) {
      throw new Error(`Sonar badge is missing or stale: ${badgePath}; run pnpm sonar.`);
    }
  }
}

function readProjectProperty(repositoryPath, name) {
  const properties = readFileSync(resolve(repositoryPath, "sonar-project.properties"), "utf8");
  const line = properties.split(/\r?\n/u).find((entry) => entry.startsWith(`${name}=`));
  if (!line) throw new Error(`Missing ${name} in sonar-project.properties.`);
  return line.slice(name.length + 1).trim();
}

async function writeProjectArtifacts(repositoryPath, project, scannerImage, sonarVersion, badgeToken) {
  const metrics = Object.fromEntries(project.measures.map(({ metric, value }) => [metric, Number(value)]));
  const severityCounts = facetValues(project, "severities");
  const typeCounts = facetValues(project, "types");
  const coverageMeasured = hasValidLcov(resolve(repositoryPath, "coverage/lcov.info"));
  project.coverageMeasured = coverageMeasured;
  const snapshot = {
    project: project.name,
    key: project.key,
    analysisDate: project.analysisDate,
    retrievedAt: project.retrievedAt,
    sonarEdition: "Community Build (local)",
    sonarVersion,
    scannerImage,
    metrics,
    openIssues: project.openIssues,
    qualityGateStatus: project.qualityGateStatus ?? "unknown",
    issuesBySeverity: severityCounts,
    issuesByType: typeCounts,
    coverage: {
      sonarPercent: metrics.coverage ?? 0,
      lcovReport: coverageMeasured ? "present" : "missing",
      measured: coverageMeasured,
      interpretation: coverageMeasured
        ? "Sonar aggregate coverage metric imported from the repository LCOV report."
        : "Sonar displays 0% because no LCOV report was supplied; test coverage is unmeasured.",
    },
  };

  const qualityDirectory = resolve(repositoryPath, "docs/quality");
  mkdirSync(qualityDirectory, { recursive: true });
  writeFileSync(resolve(qualityDirectory, "sonar-baseline.json"), `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
  const badgesDirectory = resolve(qualityDirectory, "badges");
  mkdirSync(badgesDirectory, { recursive: true });
  await downloadOfficialBadges(repositoryPath, project, badgeToken);

  const issues = (project.issueDetails ?? []).map((issue) => ({
    severity: issue.severity,
    type: issue.type,
    rule: issue.rule,
    file: issue.component.startsWith(`${project.key}:`)
      ? issue.component.slice(project.key.length + 1)
      : issue.component,
    line: issue.line ?? null,
    message: issue.message,
    effort: issue.effort ?? null,
  })).sort((left, right) =>
    left.file.localeCompare(right.file) || (left.line ?? 0) - (right.line ?? 0) || left.rule.localeCompare(right.rule),
  );
  writeFileSync(resolve(qualityDirectory, "sonar-issues.json"), `${JSON.stringify({ project: project.name, key: project.key, analysisDate: project.analysisDate, issues }, null, 2)}\n`, "utf8");
  const issueRows = issues.length
    ? issues.map((issue) => `| ${issue.severity} | ${issue.type} | ${issue.rule} | \`${issue.file}${issue.line ? `:${issue.line}` : ""}\` | ${issue.message.replaceAll("|", "\\|").replaceAll("\n", " ")} |`).join("\n")
    : "| — | — | — | — | Nenhum achado aberto. |";
  const issuesMarkdown = `# Sonar findings: ${project.name}\n\n> Generated from the local SonarQube API on ${project.retrievedAt}. This report is committed so developers and coding agents can review findings without hosted Sonar access. Do not edit findings manually; run \`pnpm sonar\`.\n\n| Severity | Type | Rule | Location | Finding |\n| --- | --- | --- | --- | --- |\n${issueRows}\n`;
  writeFileSync(resolve(qualityDirectory, "SONAR_ISSUES.md"), issuesMarkdown, "utf8");

  const duplicatePercent = metrics.duplicated_lines_density ?? 0;
  const coverageLabel = coverageMeasured ? `${metrics.coverage ?? 0}% (Sonar aggregate from LCOV)` : "Unmeasured (LCOV absent; Sonar displays 0%)";
  const qualityRulesLink = "../QUALITY_SONAR.md";
  const markdown = `# Sonar baseline: ${project.name}\n\n` +
    `> Analysis date: ${project.analysisDate ?? "unknown"}. Snapshot retrieved ${project.retrievedAt}. This is a local SonarQube Community Build analysis; it does not run in GitHub Actions.\n\n` +
    `## Quality summary\n\n` +
    `| Measure | Baseline | Target / interpretation |\n| --- | ---: | --- |\n` +
    `| Files | ${metrics.files ?? 0} | Production source files in the configured Sonar scope |\n` +
    `| Lines of code | ${(metrics.ncloc ?? 0).toLocaleString("en-US")} | Non-comment, non-blank lines |\n` +
    `| Open findings | ${project.openIssues} | Review and fix with behavior-preserving evidence |\n` +
    `| Bugs | ${metrics.bugs ?? 0} | Required: zero open |\n` +
    `| Vulnerabilities | ${metrics.vulnerabilities ?? 0} | Required: zero open |\n` +
    `| Code smells | ${metrics.code_smells ?? 0} | Required: zero open; do not suppress rules to improve the badge |\n` +
    `| Security rating | ${ratingLabel(metrics.security_rating ?? 0)} | Required: A |\n` +
    `| Reliability rating | ${ratingLabel(metrics.reliability_rating ?? 0)} | Required: A |\n` +
    `| Maintainability rating | ${ratingLabel(metrics.sqale_rating ?? 0)} | Required: A |\n` +
    `| Duplicated lines | ${duplicatePercent.toFixed(1)}% (${metrics.duplicated_lines ?? 0} lines) | Required: below 3% overall |\n` +
    `| Sonar coverage | ${coverageLabel} | Required: at least 80% per repository with measured LCOV |\n` +
    `| Quality Gate | ${project.qualityGateStatus ?? "unknown"} | Targets in the local enterprise policy |\n\n` +
    `## Finding breakdown\n\n` +
    `| Type | Count |\n| --- | ---: |\n` +
    `| Bugs | ${typeCounts.bug ?? 0} |\n| Vulnerabilities | ${typeCounts.vulnerability ?? 0} |\n| Code smells | ${typeCounts.code_smell ?? 0} |\n\n` +
    `| Severity | Count |\n| --- | ---: |\n` +
    `| Blocker | ${severityCounts.blocker ?? 0} |\n| Critical | ${severityCounts.critical ?? 0} |\n| Major | ${severityCounts.major ?? 0} |\n| Minor | ${severityCounts.minor ?? 0} |\n\n` +
    `## Reproduce and inspect\n\n` +
    `Run \`pnpm sonar\` from this repository root to refresh its snapshot, summary, findings, official Sonar SVG badge snapshots, and README links from local Sonar output. Sonar issues and scanner logs stay under ignored \`.sonar-local/reports/\`; the dashboard is <http://localhost:9000>.\n\n` +
    `${coverageMeasured ? `Sonar's aggregate coverage metric, calculated from the generated LCOV report, is ${metrics.coverage ?? 0}%; the target remains at least 80%. Vitest line coverage is reported separately in the coverage command output.` : "Coverage currently has no LCOV input. Sonar's 0% value is therefore not measured test coverage."} See the [Sonar setup](../SONAR_LOCAL.md) and [quality targets](${qualityRulesLink}).\n`;
  writeFileSync(resolve(qualityDirectory, "SONAR_SUMMARY.md"), markdown, "utf8");
  updateReadmeBadges(repositoryPath, project);
}

function hasValidLcov(lcovPath) {
  if (!existsSync(lcovPath)) return false;
  const contents = readFileSync(lcovPath, "utf8");
  return contents.includes("SF:") && contents.includes("DA:") && contents.includes("end_of_record");
}

async function sonarRequest(path, { user, password, token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  else if (user && password) {
    const encodedCredentials = Buffer.from(`${user}:${password}`, "utf8").toString("base64");
    headers.Authorization = `Basic ${encodedCredentials}`;
  }
  if (body) headers["Content-Type"] = "application/x-www-form-urlencoded";
  const response = await fetch(`${serverUrl}${path}`, {
    method: body ? "POST" : "GET",
    headers,
    body: body ? new URLSearchParams(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`SonarQube API returned ${response.status} for ${path}: ${await response.text()}`);
  if (response.status === 204) return null;
  return response.json();
}

async function ensureEnterpriseQualityGate(project, credentials) {
  const policy = JSON.parse(readFileSync(resolve(project.path, "docs/quality/sonar-quality-gate.json"), "utf8"));
  const auth = { user: "admin", password: credentials.password };
  const gates = await sonarRequest("/api/qualitygates/list", { token: credentials.token });
  let gate = gates.qualitygates.find((entry) => entry.name === policy.name);
  if (!gate) {
    const created = await sonarRequest("/api/qualitygates/create", {
      ...auth,
      body: { name: policy.name },
    });
    gate = created;
  }

  const gateDetails = await sonarRequest(`/api/qualitygates/show?name=${encodeURIComponent(policy.name)}`, {
    token: credentials.token,
  });
  const current = new Map(gateDetails.conditions.map((condition) => [condition.metric, condition]));
  for (const condition of policy.conditions) {
    const existing = current.get(condition.metric);
    const params = {
      gateName: policy.name,
      metric: condition.metric,
      op: condition.operator,
      error: condition.threshold,
    };
    if (!existing) {
      await sonarRequest("/api/qualitygates/create_condition", { ...auth, body: params });
    } else if (existing.op !== condition.operator || existing.error !== condition.threshold) {
      await sonarRequest("/api/qualitygates/update_condition", {
        ...auth,
        body: { id: existing.id, metric: condition.metric, op: condition.operator, error: condition.threshold },
      });
    }
  }
  await sonarRequest("/api/qualitygates/select", {
    ...auth,
    body: { gateName: policy.name, projectKey: project.key },
  });
}

async function ensureAnonymousLocalBrowsing(credentials) {
  const current = await sonarRequest("/api/settings/values?keys=sonar.forceAuthentication", {
    user: "admin",
    password: credentials.password,
  });
  const forceAuthentication = current.settings.find(
    (setting) => setting.key === "sonar.forceAuthentication",
  );
  if (forceAuthentication?.value !== "false") {
    await sonarRequest("/api/settings/set", {
      user: "admin",
      password: credentials.password,
      body: { key: "sonar.forceAuthentication", value: "false" },
    });
  }
  console.log("Anonymous browsing enabled for this loopback-only Sonar instance.");
}

async function waitForServer() {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    try {
      const { status } = await sonarRequest("/api/system/status");
      if (status === "UP") return;
    } catch {
      // The server can briefly reject connections while Elasticsearch initializes.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 5_000));
  }
  throw new Error("SonarQube did not become ready within 7.5 minutes. Check Docker Compose logs.");
}

async function ensureCredentials() {
  const hasSharedCredentials = existsSync(credentialsPath);
  let state = hasSharedCredentials
    ? JSON.parse(readFileSync(credentialsPath, "utf8"))
    : existsSync(legacyCredentialsPath)
      ? JSON.parse(readFileSync(legacyCredentialsPath, "utf8"))
      : null;
  if (state?.token && state?.password) {
    if (!hasSharedCredentials) {
      mkdirSync(resolve(credentialsPath, ".."), { recursive: true });
      writeFileSync(credentialsPath, `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    }
    return state;
  }

  if (!state?.password) {
    const password = randomBytes(36).toString("base64url");
    try {
      await sonarRequest("/api/users/change_password", {
        user: "admin",
        password: "admin",
        body: { login: "admin", previousPassword: "admin", password },
      });
    } catch {
      throw new Error(`Could not initialize the local admin. If this Sonar data already exists, create a scanner token and save token/password in ${credentialsPath}.`);
    }
    state = { password, token: null };
  }

  const tokenResponse = await sonarRequest("/api/user_tokens/generate", {
    user: "admin",
    password: state.password,
    body: { name: "stetsom-local-scanner", type: "GLOBAL_ANALYSIS_TOKEN" },
  });
  state.token = tokenResponse.token;
  mkdirSync(resolve(credentialsPath, ".."), { recursive: true });
  writeFileSync(credentialsPath, `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  return state;
}

async function waitForComputeEngine(taskId, token) {
  if (!taskId) return;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    const { task } = await sonarRequest(`/api/ce/task?id=${encodeURIComponent(taskId)}`, { token });
    if (task.status === "SUCCESS") return;
    if (task.status === "FAILED" || task.status === "CANCELED") {
      throw new Error(`SonarQube background task ${taskId} finished with status ${task.status}.`);
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 2_000));
  }
  throw new Error(`SonarQube did not finish background task ${taskId} within 3 minutes.`);
}

async function scanProject(project, token) {
  console.log(`\nScanning ${project.name}...`);
  const mountPath = project.path.replaceAll("\\", "/");
  const output = await runScanner(
    [
      "run",
      "--rm",
      "-e",
      "SONAR_HOST_URL=http://host.docker.internal:9000",
      "-e",
      `SONAR_TOKEN=${token}`,
      "-v",
      `${mountPath}:/usr/src`,
      "-v",
      `${scannerCacheVolume}:/opt/sonar-scanner/.sonar/cache`,
      scannerImage,
    ],
    resolve(reportsDirectory, `${project.key}-scanner.log`),
  );
  const taskId = output.match(/\/api\/ce\/task\?id=([a-f\d-]+)/i)?.[1];
  await waitForComputeEngine(taskId, token);
}

async function getAllProjectIssues(projectKey, token) {
  const pageSize = 500;
  const issues = [];
  let total = 0;
  let facets = [];

  for (let page = 1; issues.length < total || page === 1; page += 1) {
    const response = await sonarRequest(
      `/api/issues/search?componentKeys=${encodeURIComponent(projectKey)}&resolved=false&p=${page}&ps=${pageSize}&facets=severities,types`,
      { token },
    );
    if (page === 1) {
      total = response.paging.total;
      facets = response.facets;
    }
    issues.push(...response.issues);
    if (response.issues.length === 0) break;
  }

  return { total, facets, issues };
}

async function getProjectReport(project, credentials) {
  const key = encodeURIComponent(project.key);
  const measuresResponse = await sonarRequest(
    `/api/measures/component?component=${key}&metricKeys=${metricKeys}`,
    { token: credentials.token },
  );
  const issuesResponse = await getAllProjectIssues(project.key, credentials.token);
  const analysesResponse = await sonarRequest(`/api/project_analyses/search?project=${key}&ps=1`, {
    user: "admin",
    password: credentials.password,
  });
  const qualityGateResponse = await sonarRequest(`/api/qualitygates/project_status?projectKey=${key}`, {
    token: credentials.token,
  });
  return {
    name: project.name,
    key: project.key,
    measures: measuresResponse.component.measures,
    openIssues: issuesResponse.total,
    issueFacets: issuesResponse.facets,
    issueDetails: issuesResponse.issues.map(({ key: issueKey, severity, type, rule, component, line, message, effort }) => ({
      key: issueKey,
      severity,
      type,
      rule,
      component,
      line,
      message,
      effort,
    })),
    qualityGateStatus: qualityGateResponse.projectStatus.status,
    analysisDate: analysesResponse.analyses?.[0]?.date ?? null,
    retrievedAt: new Date().toISOString(),
  };
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.check) {
    runLightweightCheck();
    return;
  }
  mkdirSync(reportsDirectory, { recursive: true });

  let coverageThresholdMet = true;
  if (!options.skipScan) coverageThresholdMet = await runCoverageSuite();

  if (!options.skipStart) {
    console.log("Starting local SonarQube Community Build...");
    await run("docker", ["compose", "-p", "stetsom-api", "-f", composeFile, "up", "-d"]);
  }
  await waitForServer();
  const serverStatus = await sonarRequest("/api/system/status");
  const credentials = await ensureCredentials();
  await ensureAnonymousLocalBrowsing(credentials);
  const projects = repositoryPaths.map((path) => ({
    name: readProjectProperty(path, "sonar.projectName"),
    path,
    key: readProjectProperty(path, "sonar.projectKey"),
  }));

  for (const project of projects) await ensureEnterpriseQualityGate(project, credentials);

  if (!options.skipScan) {
    await run("docker", ["volume", "create", scannerCacheVolume], { stdio: "ignore" });
    for (const project of projects) await scanProject(project, credentials.token);
  }

  const results = [];
  for (const project of projects) results.push(await getProjectReport(project, credentials));
  const report = {
    server: serverUrl,
    sonarEdition: "Community Build (local)",
    sonarVersion: serverStatus.version,
    scannerImage,
    projects: results,
    note: "Sonar reports 0% when no LCOV is imported; in this baseline that value means coverage instrumentation is absent and is not a measured test-coverage rate. Generated Orval files are excluded from frontend analysis.",
  };
  const reportPath = resolve(reportsDirectory, "baseline.json");
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  for (const project of results) {
    const targetRepository = projects.find(({ key }) => key === project.key)?.path;
    if (!targetRepository) throw new Error(`Missing repository path for Sonar project ${project.key}.`);
    const badgeToken = await ensureProjectBadgeToken(project, credentials);
    await writeProjectArtifacts(targetRepository, project, scannerImage, serverStatus.version, badgeToken);
  }
  console.log(`\nBaseline saved to ${reportPath}`);
  console.log(`SonarQube dashboard: ${serverUrl}`);
  for (const project of results) {
    const measure = (name) => project.measures.find(({ metric }) => metric === name)?.value ?? "n/a";
    console.log(
      `${project.name}: ${measure("files")} files, ${measure("ncloc")} NCLOC, ${project.openIssues} open issues ` +
        `(${measure("bugs")} bugs, ${measure("vulnerabilities")} vulnerabilities, ${measure("code_smells")} code smells), ` +
        `${measure("duplicated_lines_density")}% duplicated lines, ${measure("coverage")}% coverage in Sonar.`,
    );
  }
  console.log(`Local baseline, SVG badges, summary, findings, and README badges were refreshed for ${results.length} project.`);
  const qualityGateMet = results.every((project) => project.qualityGateStatus === "OK");
  if (!qualityGateMet) {
    console.error("At least one local Sonar Quality Gate is unmet; review the generated summary and badges.");
  }
  if (!coverageThresholdMet || !qualityGateMet) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
