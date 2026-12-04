import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";

function git(root, args, input) {
  return execFileSync("git", args, { cwd: root, input, maxBuffer: 256 * 1024 * 1024 });
}

function gitPaths(root, args) {
  return git(root, args).toString("utf8").split("\0").filter(Boolean);
}

function isAnalysisInput(path) {
  return /^(?:src|test|tests|__tests__|__fixtures__|fixtures|prisma|public|messages)\//u.test(path)
    || /^scripts\/(?:sonar(?:-inputs)?\.mjs|.*(?:fixture|mock).*\.[cm]?[jt]s)$/u.test(path)
    || /^(?:package\.json|pnpm-(?:lock|workspace)\.ya?ml|sonar-project\.properties|docker-compose\.sonar\.yml|docs\/quality\/sonar-quality-gate\.json|(?:vitest|vite|next|orval|postcss|test|eslint|biome|tsconfig)[.-][^/]+)$/u.test(path)
      && path !== "tsconfig.tsbuildinfo";
}

function appendInput(hash, path, bytes) {
  const content = bytes.includes(0) ? bytes : Buffer.from(bytes.toString("latin1").replaceAll("\r\n", "\n"), "latin1");
  hash.update(JSON.stringify([path, content.length])).update(content);
}

function indexInputs(root) {
  const entries = gitPaths(root, ["ls-files", "--stage", "-z"]).flatMap((entry) => {
    const separator = entry.indexOf("\t");
    const [mode, oid, stage] = entry.slice(0, separator).split(" ");
    const path = entry.slice(separator + 1);
    return stage === "0" && mode !== "160000" && isAnalysisInput(path) ? [[path, oid]] : [];
  });
  entries.sort(([left], [right]) => left < right ? -1 : Number(left > right));
  if (!entries.length) return [];
  const objects = git(root, ["cat-file", "--batch"], entries.map(([, oid]) => `${oid}\n`).join(""));
  let offset = 0;
  return entries.map(([path]) => {
    const endOfHeader = objects.indexOf(10, offset);
    const [, type, size] = objects.toString("ascii", offset, endOfHeader).split(" ");
    if (type !== "blob" || !/^\d+$/u.test(size)) throw new Error(`Could not read staged input ${path}.`);
    const start = endOfHeader + 1;
    offset = start + Number(size) + 1;
    return [path, objects.subarray(start, offset - 1)];
  });
}

export function inputHash(root, staged = false) {
  const hash = createHash("sha256");
  hash.update("sonar-inputs-v1\0");
  if (staged) {
    for (const [path, bytes] of indexInputs(root)) appendInput(hash, path, bytes);
  } else {
    const paths = new Set(gitPaths(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]));
    for (const path of [...paths].filter(isAnalysisInput).sort()) {
      try {
        appendInput(hash, path, readFileSync(resolve(root, path)));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  }
  return hash.digest("hex");
}

export function baseCommit(root) {
  return git(root, ["rev-parse", "HEAD"]).toString("utf8").trim();
}

function checkFreshness(root, staged) {
  if (staged && !gitPaths(root, ["diff", "--cached", "--name-only", "--no-renames", "-z"]).some(isAnalysisInput)) return;
  const snapshotPath = "docs/quality/sonar-baseline.json";
  let snapshot;
  try {
    const data = staged ? git(root, ["show", `:${snapshotPath}`]) : readFileSync(resolve(root, snapshotPath));
    snapshot = JSON.parse(data.toString("utf8"));
  } catch {
    console.warn("Sonar snapshot is unavailable. Run pnpm sonar locally.");
    return;
  }
  if (!snapshot.analysisId || snapshot.origin?.inputHash !== inputHash(root, staged)) {
    console.warn(`Sonar snapshot does not match the ${staged ? "staged" : "working tree"} inputs (last analysis: ${snapshot.analysisDate ?? "unknown"}). Run pnpm sonar locally.`);
    return;
  }
  console.log(`Sonar snapshot matches the ${staged ? "staged" : "working tree"} inputs (analysis ${snapshot.analysisId}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values } = parseArgs({ options: { staged: { type: "boolean" } } });
    checkFreshness(process.cwd(), values.staged);
  } catch (error) {
    console.warn(`Sonar snapshot freshness could not be checked: ${error.message}`);
  }
}
