#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { closeSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { finished } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { baseCommit, inputHash } from "./sonar-inputs.mjs";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryPath = resolve(scriptDirectory, "..");
const apiComposeFile = resolve(repositoryPath, "..", "stetsom-api", "docker-compose.sonar.yml");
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
  for (const argument of argv) {
    if (argument === "--check") options.check = true;
    else if (argument === "--password") options.password = true;
    else if (argument === "--skip-scan") options.skipScan = true;
    else if (argument === "--skip-start") options.skipStart = true;
    else if (argument === "--up") options.up = true;
    else if (argument === "--with-http-mcp") options.withHttpMcp = true;
    else throw new Error(`Unknown argument: ${argument}`);
  }
  if (options.withHttpMcp && !options.up) {
    throw new Error("--with-http-mcp requires --up.");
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
  console.log("Running Vitest with coverage...");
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

async function runScanner(args, logPath, token) {
  console.log(`Scanner log: ${logPath}`);
  const log = createWriteStream(logPath);
  const logFinished = finished(log);
  let lastOutput = Date.now();
  const progress = setInterval(() => {
    const seconds = Math.floor((Date.now() - lastOutput) / 1_000);
    if (seconds >= 30) console.log(`Scanner still running. Last output ${seconds}s ago.`);
  }, 30_000);

  const scan = new Promise((resolvePromise, reject) => {
    const child = spawn("docker", args, { cwd: repositoryPath, env: { ...process.env, SONAR_TOKEN: token }, stdio: ["ignore", "pipe", "pipe"] });
    for (const stream of [child.stdout, child.stderr]) {
      stream.pipe(stream === child.stdout ? process.stdout : process.stderr, { end: false });
      stream.pipe(log, { end: false });
      stream.on("data", () => { lastOutput = Date.now(); });
    }
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code !== 0) reject(new Error(`Scanner exited with ${signal ?? `code ${code}`}. See ${logPath}`));
      else resolvePromise();
    });
  }).finally(() => {
    clearInterval(progress);
    log.end();
  });
  await Promise.all([scan, logFinished]);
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

async function downloadOfficialBadges(repositoryPath, project, badgeToken, artifacts) {
  const badgesDirectory = resolve(repositoryPath, "docs/quality/badges");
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
    artifacts.set(resolve(badgesDirectory, `${badge.id}.svg`), svg);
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

function prepareReadmeBadges(repositoryPath, project, artifacts) {
  const readmePath = resolve(repositoryPath, "README.md");
  let readme = readFileSync(readmePath, "utf8");
  const link = "docs/quality/sonar-baseline.json";
  const badges = getBadges(project);
  readme = replaceReadmeBadge(readme, "<!-- sonar-metric:start -->", "<!-- sonar-metric:end -->", makeReadmeBadges(project, link, badges.filter(({ section }) => section === "header")), readmePath);
  readme = replaceReadmeBadge(readme, "<!-- sonar-quality-gate:start -->", "<!-- sonar-quality-gate:end -->", makeReadmeBadges(project, link, badges.filter(({ section }) => section === "quality")), readmePath);
  artifacts.set(readmePath, readme);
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
  checkRepositoryArtifacts(repositoryPath);
  console.log("Sonar lightweight check: configuration, summary, SVG badges, metric snapshot, and README values are consistent. No Docker or scan was run.");
}

function checkRepositoryArtifacts(repositoryPath, artifacts = new Map()) {
  const exists = (path) => artifacts.has(path) || existsSync(path);
  const read = (path) => artifacts.get(path) ?? readFileSync(path, "utf8");
  const propertiesPath = resolve(repositoryPath, "sonar-project.properties");
  const snapshotPath = resolve(repositoryPath, "docs/quality/sonar-baseline.json");
  const summaryPath = resolve(repositoryPath, "docs/quality/SONAR_SUMMARY.md");
  const issuesPath = resolve(repositoryPath, "docs/quality/SONAR_ISSUES.md");
  const issuesJsonPath = resolve(repositoryPath, "docs/quality/sonar-issues.json");
  const policyPath = resolve(repositoryPath, "docs/quality/sonar-quality-gate.json");
  const readmePath = resolve(repositoryPath, "README.md");
  for (const path of [propertiesPath, snapshotPath, summaryPath, issuesPath, issuesJsonPath, policyPath, readmePath]) {
    if (!exists(path)) throw new Error(`Missing local Sonar artifact: ${path}`);
  }
  const projectKey = readProjectProperty(repositoryPath, "sonar.projectKey");
  const projectName = readProjectProperty(repositoryPath, "sonar.projectName");
  const policy = JSON.parse(read(policyPath));
  const snapshot = JSON.parse(read(snapshotPath));
  const issuesSnapshot = JSON.parse(read(issuesJsonPath));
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
  const readme = read(readmePath);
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
    const svg = exists(badgePath) ? read(badgePath) : "";
    if (!svg.trimStart().startsWith("<svg") || svg.includes("localhost") || svg.includes("127.0.0.1") || /token=[^&\s"']+/iu.test(svg)) {
      throw new Error(`Sonar badge is missing or stale: ${badgePath}; run pnpm sonar.`);
    }
  }
}

function readProjectProperty(repositoryPath, name, file = resolve(repositoryPath, "sonar-project.properties")) {
  const properties = readFileSync(file, "utf8");
  const line = properties.split(/\r?\n/u).find((entry) => entry.startsWith(`${name}=`));
  if (!line || !line.slice(name.length + 1).trim()) throw new Error(`Missing ${name} in ${file}.`);
  return line.slice(name.length + 1).trim();
}

async function prepareProjectArtifacts(repositoryPath, project, scannerImage, sonarVersion, badgeToken) {
  const artifacts = new Map();
  const metrics = Object.fromEntries(project.measures.map(({ metric, value }) => [metric, Number(value)]));
  const severityCounts = facetValues(project, "severities");
  const typeCounts = facetValues(project, "types");
  const coverageMeasured = project.coverageMeasured;
  const snapshot = {
    project: project.name,
    key: project.key,
    analysisId: project.analysisId,
    analysisDate: project.analysisDate,
    origin: project.origin,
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
      lcovReport: coverageMeasured ? "present" : "unknown",
      measured: coverageMeasured,
      interpretation: coverageMeasured
        ? "Sonar aggregate coverage metric imported from the repository LCOV report."
        : "LCOV provenance is unknown for this analysis.",
    },
  };

  const qualityDirectory = resolve(repositoryPath, "docs/quality");
  artifacts.set(resolve(qualityDirectory, "sonar-baseline.json"), `${JSON.stringify(snapshot, null, 2)}\n`);
  await downloadOfficialBadges(repositoryPath, project, badgeToken, artifacts);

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
  artifacts.set(resolve(qualityDirectory, "sonar-issues.json"), `${JSON.stringify({ project: project.name, key: project.key, analysisId: project.analysisId, analysisDate: project.analysisDate, issues }, null, 2)}\n`);
  const issueRows = issues.length
    ? issues.map((issue) => `| ${issue.severity} | ${issue.type} | ${issue.rule} | \`${issue.file}${issue.line ? `:${issue.line}` : ""}\` | ${issue.message.replaceAll("|", "\\|").replaceAll("\n", " ")} |`).join("\n")
    : "| — | — | — | — | Nenhum achado aberto. |";
  const issuesMarkdown = `# Sonar findings: ${project.name}\n\n> Generated from the local SonarQube API on ${project.retrievedAt}. This report is committed so developers and coding agents can review findings without hosted Sonar access. Do not edit findings manually; run \`pnpm sonar\`.\n\n| Severity | Type | Rule | Location | Finding |\n| --- | --- | --- | --- | --- |\n${issueRows}\n`;
  artifacts.set(resolve(qualityDirectory, "SONAR_ISSUES.md"), issuesMarkdown);

  const duplicatePercent = metrics.duplicated_lines_density ?? 0;
  const coverageLabel = coverageMeasured ? `${metrics.coverage ?? 0}% (Sonar aggregate from LCOV)` : "Unverified (LCOV provenance unknown)";
  const qualityRulesLink = "../QUALITY_SONAR.md";
  const markdown = `# Sonar baseline: ${project.name}\n\n` +
    `> Analysis date: ${project.analysisDate ?? "unknown"}. Snapshot retrieved ${project.retrievedAt}. This is a local SonarQube Community Build analysis; it does not run in GitHub Actions.\n\n` +
    `Analysis ID: \`${project.analysisId}\`. Input fingerprint: ${project.origin ? `\`${project.origin.inputHash}\`` : "unknown"}.\n\n` +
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
    `${coverageMeasured ? `Sonar's aggregate coverage metric, calculated from the generated LCOV report, is ${metrics.coverage ?? 0}%; the target remains at least 80%. Vitest line coverage is reported separately in the coverage command output.` : "LCOV provenance is unknown for this analysis."} See the [Sonar setup](../SONAR_LOCAL.md) and [quality targets](${qualityRulesLink}).\n`;
  artifacts.set(resolve(qualityDirectory, "SONAR_SUMMARY.md"), markdown);
  prepareReadmeBadges(repositoryPath, project, artifacts);
  checkRepositoryArtifacts(repositoryPath, artifacts);
  return artifacts;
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

function sonarComposeFile() {
  const isFrontend = readProjectProperty(repositoryPath, "sonar.projectKey") === "stetsom-front-local";
  return isFrontend && existsSync(apiComposeFile) ? apiComposeFile : resolve(repositoryPath, "docker-compose.sonar.yml");
}

async function startServer() {
  const current = await sonarRequest("/api/system/status").catch(() => null);
  if (current?.status === "UP") return current;
  if (!current) {
    await run("docker", ["compose", "-p", "stetsom-api", "-f", sonarComposeFile(), "up", "-d", "sonar-db", "sonarqube"]);
  }
  await waitForServer();
  return sonarRequest("/api/system/status");
}

async function withLocalLock(action) {
  const lockPath = resolve(localStateDirectory, "stetsom-sonar", "scan.lock");
  mkdirSync(dirname(lockPath), { recursive: true });
  // Both projects share bootstrap credentials and the same server.
  let lock;
  let announcedWait = false;
  const deadline = Date.now() + 600_000;
  while (lock === undefined) {
    try {
      lock = openSync(lockPath, "wx", 0o600);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if (!announcedWait) {
        console.log(`Waiting for the local Sonar lock: ${lockPath}`);
        announcedWait = true;
      }
      if (Date.now() >= deadline) throw new Error(`Another local Sonar command holds ${lockPath}. If its process has terminated, remove the stale lock and retry.`);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 1_000));
    }
  }
  try {
    writeFileSync(lock, `${process.pid}\n`);
    return await action();
  } finally {
    closeSync(lock);
    unlinkSync(lockPath);
  }
}

function publishArtifacts(artifacts) {
  const staging = mkdtempSync(resolve(localDirectory, "publish-"));
  const files = [];
  try {
    for (const [path, contents] of artifacts) {
      const old = existsSync(path) ? readFileSync(path) : null;
      if (old?.equals(Buffer.from(contents))) continue;
      const entry = { path, temp: resolve(staging, `${files.length}`), old, published: false };
      files.push(entry);
      writeFileSync(entry.temp, contents);
    }
    for (const entry of files) {
      mkdirSync(dirname(entry.path), { recursive: true });
      renameSync(entry.temp, entry.path);
      entry.published = true;
    }
  } catch (error) {
    for (const { path, old, published } of files.reverse()) {
      if (!published) continue;
      if (old) writeFileSync(path, old);
      else unlinkSync(path);
    }
    throw error;
  } finally {
    for (const { temp } of files) if (existsSync(temp)) unlinkSync(temp);
    rmdirSync(staging);
  }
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
  for (let attempt = 0; attempt < 90; attempt += 1) {
    const { task } = await sonarRequest(`/api/ce/task?id=${encodeURIComponent(taskId)}`, { token });
    if (task.status === "SUCCESS" && task.analysisId) return task.analysisId;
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
  const metadata = `.sonar-local/reports/report-task-${randomBytes(8).toString("hex")}.txt`;
  await runScanner(
    [
      "run",
      "--rm",
      "-e",
      "SONAR_HOST_URL=http://host.docker.internal:9000",
      "-e",
      "SONAR_TOKEN",
      "-v",
      `${mountPath}:/usr/src`,
      "-v",
      `${scannerCacheVolume}:/opt/sonar-scanner/.sonar/cache`,
      scannerImage,
      `-Dsonar.scanner.metadataFilePath=/usr/src/${metadata}`,
    ],
    resolve(reportsDirectory, `${project.key}-scanner.log`),
    token,
  );
  const metadataPath = resolve(repositoryPath, metadata);
  const taskId = readProjectProperty(dirname(metadataPath), "ceTaskId", metadataPath);
  console.log(`Scanner upload complete. Waiting for SonarQube task ${taskId}...`);
  return waitForComputeEngine(taskId, token);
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

async function latestAnalysis(key, credentials) {
  const result = await sonarRequest(`/api/project_analyses/search?project=${encodeURIComponent(key)}&ps=1`, {
    user: "admin",
    password: credentials.password,
  });
  const analysis = result.analyses?.[0];
  if (!analysis?.key) throw new Error(`No published analysis for ${key}. Run pnpm sonar first.`);
  return analysis;
}

async function getProjectReport(project, credentials, analysis) {
  const key = encodeURIComponent(project.key);
  const measuresResponse = await sonarRequest(
    `/api/measures/component?component=${key}&metricKeys=${metricKeys}`,
    { token: credentials.token },
  );
  const issuesResponse = await getAllProjectIssues(project.key, credentials.token);
  if (issuesResponse.issues.length !== issuesResponse.total) throw new Error("Sonar returned an incomplete issues report.");
  const qualityGateResponse = await sonarRequest(`/api/qualitygates/project_status?analysisId=${encodeURIComponent(analysis.key)}`, {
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
    gateConditions: qualityGateResponse.projectStatus.conditions ?? [],
    analysisId: analysis.key,
    analysisDate: analysis.date,
    retrievedAt: new Date().toISOString(),
  };
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.password) {
    const path = existsSync(credentialsPath) ? credentialsPath : legacyCredentialsPath;
    let password;
    try {
      ({ password } = JSON.parse(readFileSync(path, "utf8")));
    } catch {
      throw new Error("Could not read local SonarQube credentials. Run pnpm sonar to initialize them.");
    }
    if (typeof password !== "string" || !password) {
      throw new Error("The local SonarQube credentials file has no admin password.");
    }
    console.log(password);
    return;
  }
  if (options.check) {
    runLightweightCheck();
    return;
  }
  if (options.up) {
    const status = await startServer();
    if (options.withHttpMcp) {
      await run("docker", ["compose", "-p", "stetsom-api", "-f", resolve(repositoryPath, "docker-compose.sonar.yml"), "up", "-d", "--no-deps", "sonar-mcp"]);
    }
    console.log(`SonarQube ${status.version} is ready at ${serverUrl}.`);
    return;
  }
  await withLocalLock(() => analyze(options));
}

async function analyze(options) {
  mkdirSync(reportsDirectory, { recursive: true });
  const project = {
    name: readProjectProperty(repositoryPath, "sonar.projectName"),
    path: repositoryPath,
    key: readProjectProperty(repositoryPath, "sonar.projectKey"),
  };
  if (!options.skipScan) console.log("Reading Sonar analysis inputs...");
  const origin = options.skipScan ? null : { inputHash: inputHash(repositoryPath), baseCommit: baseCommit(repositoryPath) };
  const coverageThresholdMet = options.skipScan || await runCoverageSuite();
  if (origin && !hasValidLcov(resolve(repositoryPath, "coverage/lcov.info"))) {
    throw new Error("Vitest did not produce valid LCOV. The previous Sonar artifacts were preserved.");
  }
  console.log("Checking the local SonarQube server...");
  if (options.skipStart) await waitForServer();
  const serverStatus = options.skipStart ? await sonarRequest("/api/system/status") : await startServer();
  const credentials = await ensureCredentials();
  let expectedAnalysisId;
  if (origin) {
    await ensureAnonymousLocalBrowsing(credentials);
    await ensureEnterpriseQualityGate(project, credentials);
    await run("docker", ["volume", "create", scannerCacheVolume], { stdio: "ignore" });
    expectedAnalysisId = await scanProject(project, credentials.token);
  }

  const analysis = await latestAnalysis(project.key, credentials);
  if (expectedAnalysisId && expectedAnalysisId !== analysis.key) throw new Error("The scanner analysis is no longer the latest project analysis. Retry pnpm sonar.");
  const result = await getProjectReport(project, credentials, analysis);
  const snapshotPath = resolve(repositoryPath, "docs/quality/sonar-baseline.json");
  const previous = existsSync(snapshotPath) ? JSON.parse(readFileSync(snapshotPath, "utf8")) : null;
  const sameAnalysis = previous?.key === result.key && previous.analysisId === result.analysisId;
  result.origin = origin ?? (sameAnalysis ? previous.origin : null) ?? null;
  result.coverageMeasured = Boolean(origin || (sameAnalysis && previous.coverage?.measured));
  if (sameAnalysis) result.retrievedAt = previous.retrievedAt;

  const policy = JSON.parse(readFileSync(resolve(repositoryPath, "docs/quality/sonar-quality-gate.json"), "utf8"));
  const liveConditions = new Map(result.gateConditions.map((condition) => [condition.metricKey, condition]));
  const policyMetrics = new Set(policy.conditions.map(({ metric }) => metric));
  const extraMetrics = [...liveConditions.keys()].filter((metric) => !policyMetrics.has(metric));
  const differingMetrics = policy.conditions.filter(({ metric, operator, threshold }) => {
    const live = liveConditions.get(metric);
    return live?.comparator !== operator || live?.errorThreshold !== threshold;
  }).map(({ metric }) => metric);
  if (extraMetrics.length) console.warn(`Additional server Quality Gate conditions: ${extraMetrics.join(", ")}.`);
  if (differingMetrics.length) console.warn(`Quality Gate conditions absent or different in this analysis: ${differingMetrics.join(", ")}.`);

  const badgeToken = await ensureProjectBadgeToken(result, credentials);
  const reportScanner = origin ? scannerImage : sameAnalysis ? previous.scannerImage : "unknown";
  const artifacts = await prepareProjectArtifacts(repositoryPath, result, reportScanner, serverStatus.version, badgeToken);
  if ((await latestAnalysis(project.key, credentials)).key !== analysis.key) {
    throw new Error("A newer Sonar analysis arrived during report collection. Retry pnpm sonar.");
  }
  if (origin && inputHash(repositoryPath) !== origin.inputHash) {
    throw new Error("Sonar inputs changed during analysis. The previous artifacts were preserved. Retry pnpm sonar.");
  }
  publishArtifacts(artifacts);
  const report = { server: serverUrl, sonarEdition: "Community Build (local)", sonarVersion: serverStatus.version, scannerImage: reportScanner, projects: [result] };
  const reportPath = resolve(reportsDirectory, "baseline.json");
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  const coverage = result.measures.find(({ metric }) => metric === "coverage")?.value;
  console.log(`${result.name}: analysis ${result.analysisId}, Quality Gate ${result.qualityGateStatus}, coverage ${result.coverageMeasured ? `${coverage}%` : "unverified"}, ${result.openIssues} open issues.`);
  console.log(`Local snapshot, findings, badges and README refreshed. Raw report: ${reportPath}`);
  if (!coverageThresholdMet || result.qualityGateStatus !== "OK") process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
