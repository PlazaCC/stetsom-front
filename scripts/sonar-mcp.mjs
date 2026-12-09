import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { resolve } from "node:path";

const stateRoot =
  process.env.LOCALAPPDATA ??
  process.env.XDG_STATE_HOME ??
  resolve(homedir(), ".local", "state");
const tokenPath = resolve(stateRoot, "stetsom-sonar", "mcp-token");
const image = "sonarsource/sonarqube-mcp:latest";

async function loadToken() {
  const environmentToken = process.env.STETSOM_SONAR_MCP_TOKEN?.trim();
  if (environmentToken) return environmentToken;

  const savedToken = await readFile(tokenPath, "utf8").catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return "";
  });
  const token = savedToken.trim();
  if (!token)
    throw new Error(
      "Save a SonarQube reader token in the local mcp-token file. See docs/SONAR_LOCAL.md.",
    );
  return token;
}

async function main() {
  const token = await loadToken();
  const properties = await readFile(
    new URL("../sonar-project.properties", import.meta.url),
    "utf8",
  );
  const projectKey = /^sonar\.projectKey\s*=\s*(\S+)/mu.exec(properties)?.[1];
  if (!projectKey)
    throw new Error("Missing sonar.projectKey in sonar-project.properties.");

  const settings = {
    SONARQUBE_TOKEN: token,
    SONARQUBE_URL: "http://sonarqube:9000",
    SONARQUBE_PROJECT_KEY: projectKey,
    SONARQUBE_READ_ONLY: "true",
    SONARQUBE_TOOLSETS: "issues,rules,measures,quality-gates",
  };
  const child = spawn(
    "docker",
    [
      "run",
      "--init",
      "--rm",
      "-i",
      "--network",
      "stetsom-api_default",
      ...Object.keys(settings).flatMap((name) => ["-e", name]),
      image,
    ],
    { env: { ...process.env, ...settings }, stdio: "inherit" },
  );
  child.once("error", (error) => {
    console.error(`Sonar MCP: ${error.message}`);
    process.exitCode = 1;
  });
  child.once("exit", (code) => {
    process.exitCode = code ?? 1;
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
