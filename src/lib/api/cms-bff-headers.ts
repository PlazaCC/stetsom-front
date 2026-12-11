import { isIP } from "node:net";

const localDevelopmentSecret = "stetsom-local-cms-bff-secret-only";

export function createCmsBffHeaders(
  request: Request,
  contentType?: string,
  env: NodeJS.ProcessEnv = process.env,
): Headers {
  const secret =
    env.CMS_BFF_SECRET ??
    (env.NODE_ENV === "production" ? undefined : localDevelopmentSecret);
  if (!secret) throw new Error("CMS_BFF_SECRET is not configured");
  if (env.NODE_ENV === "production" && secret === localDevelopmentSecret) {
    throw new Error("CMS_BFF_SECRET must use a private production value");
  }

  const headers = new Headers();
  headers.set("x-cms-bff-secret", secret);
  if (contentType) headers.set("Content-Type", contentType);

  // Vercel overwrites this platform header with the verified request IP.
  // Never forward client-controlled X-Forwarded-For values.
  const trustedIp =
    env.VERCEL === "1"
      ? request.headers.get("x-vercel-forwarded-for")?.trim()
      : undefined;
  if (trustedIp && isIP(trustedIp)) headers.set("x-cms-client-ip", trustedIp);
  return headers;
}
