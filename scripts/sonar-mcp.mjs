import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";

const stateRoot = process.env.LOCALAPPDATA ?? process.env.XDG_STATE_HOME ?? resolve(homedir(), ".local", "state");
const tokenPath = resolve(stateRoot, "stetsom-sonar", "mcp-token");
const image = "sonarsource/sonarqube-mcp:latest";

async function main() {
  const properties = readFileSync(new URL("../sonar-project.properties", import.meta.url), "utf8");
  const projectKey = /^sonar\.projectKey\s*=\s*(\S+)/mu.exec(properties)?.[1];
  if (!projectKey) throw new Error("Missing sonar.projectKey in sonar-project.properties.");
  let token = process.env.STETSOM_SONAR_MCP_TOKEN?.trim();
  if (!token) {
    try {
      token = readFileSync(tokenPath, "utf8").trim();
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  if (!token) throw new Error(`Configure a local SonarQube reader token in ${tokenPath} or STETSOM_SONAR_MCP_TOKEN.`);
  const response = await fetch("http://localhost:9000/api/system/status", { signal: AbortSignal.timeout(3_000) }).catch(() => null);
  if (!response?.ok || (await response.json()).status !== "UP") {
    throw new Error("Local SonarQube is unavailable. Run pnpm sonar:up from this repository.");
  }

  const settings = {
    SONARQUBE_TOKEN: token,
    SONARQUBE_URL: "http://sonarqube:9000",
    SONARQUBE_PROJECT_KEY: projectKey,
    SONARQUBE_READ_ONLY: "true",
    SONARQUBE_TOOLSETS: "issues,rules,measures,quality-gates",
  };
  const child = spawn("docker", [
    "run", "--init", "--rm", "-i", "--network", "stetsom-api_default",
    ...Object.keys(settings).flatMap((name) => ["-e", name]), image,
  ], { env: { ...process.env, ...settings }, stdio: "inherit" });
  child.once("error", (error) => {
    console.error(`Sonar MCP: ${error.message}`);
    process.exitCode = 1;
  });
  child.once("exit", (code) => { process.exitCode = code ?? 1; });
}

main().catch((error) => {
  console.error(`Sonar MCP: ${error.message}`);
  process.exitCode = 1;
});
