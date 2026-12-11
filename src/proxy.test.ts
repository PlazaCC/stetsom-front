import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { refresh, verify, rotate, redirect, locale } = vi.hoisted(() => ({
  refresh: vi.fn(),
  verify: vi.fn(),
  rotate: vi.fn(),
  redirect: vi.fn(),
  locale: vi.fn(),
}));
vi.mock("@/lib/api/refresh-access-token", () => ({
  refreshAccessToken: refresh,
}));
vi.mock("@/lib/api/verify-admin-token", () => ({ verifyAdminToken: verify }));
vi.mock("@/lib/api/auth-cookies", () => ({ rotateAccessTokenCookie: rotate }));
vi.mock("@/lib/redirects/resolve", () => ({ resolveRedirect: redirect }));
vi.mock("next-intl/middleware", () => ({ default: () => locale }));

import { config, proxy } from "./proxy";

const req = (pathname: string, cookies?: Record<string, string>) =>
  new NextRequest(`https://site.test${pathname}`, {
    headers: cookies
      ? {
          cookie: Object.entries(cookies)
            .map(([key, value]) => `${key}=${value}`)
            .join("; "),
        }
      : undefined,
  });

describe("proxy middleware", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("USE_MOCK_DATA", "0");
    refresh.mockReset();
    verify.mockReset();
    rotate.mockReset();
    redirect.mockReset().mockResolvedValue(null);
    locale.mockReset().mockResolvedValue(new Response("localized"));
  });

  it("matches reserved path segments without excluding similarly named routes", () => {
    const siteMatcher = new RegExp(`^${config.matcher[0] as string}`);
    const matches = (url: string) => siteMatcher.test(url);

    expect(matches("/api/auth/login")).toBe(false);
    expect(matches("/apiary")).toBe(true);
    expect(matches("/_next/static/chunk.js")).toBe(false);
    expect(matches("/figma-assets/logo.svg")).toBe(false);
    expect(matches("/figma-assets-old")).toBe(true);
  });

  it("leaves login accessible and accepts valid admin sessions", async () => {
    expect(
      (await proxy(req("/painel-web/login"))).headers.get("location"),
    ).toBeNull();
    verify.mockResolvedValue(true);
    expect(
      (
        await proxy(req("/painel-web/products", { admin_token: "access" }))
      ).headers.get("x-middleware-rewrite"),
    ).toContain("/admin/products");
    expect(verify).toHaveBeenCalledWith("access");
  });

  it("keeps account activation public with no-store and no-referrer headers", async () => {
    const response = await proxy(req("/painel-web/ativar-conta"));

    expect(response.headers.get("x-middleware-rewrite")).toContain(
      "/admin/ativar-conta",
    );
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(verify).not.toHaveBeenCalled();
  });

  it("renews an expired access token before redirecting unauthenticated users", async () => {
    refresh.mockResolvedValueOnce("renewed-token");
    const renewed = await proxy(
      req("/painel-web/products", { admin_refresh_token: "refresh" }),
    );
    expect(renewed.headers.get("x-middleware-rewrite")).toContain(
      "/admin/products",
    );
    expect(renewed.headers.get("x-middleware-override-headers")).toContain(
      "cookie",
    );
    expect(renewed.headers.get("x-middleware-request-cookie")).toContain(
      "admin_token=renewed-token",
    );
    expect(rotate).toHaveBeenCalledWith(expect.anything(), "renewed-token");
    const redirected = await proxy(req("/painel-web/products"));
    expect(redirected.headers.get("location")).toContain(
      "/painel-web/login?redirect=%2Fpainel-web%2Fproducts",
    );
  });

  it("accepts mock admin cookies and resolves legacy redirects before locale middleware", async () => {
    vi.stubEnv("USE_MOCK_DATA", "1");
    expect(
      (
        await proxy(req("/painel-web/products", { admin_token: "demo" }))
      ).headers.get("x-middleware-rewrite"),
    ).toContain("/admin/products");
    redirect.mockResolvedValue("https://cdn.test/manual.pdf");
    const legacy = await proxy(req("/manual.pdf"));
    expect(legacy.status).toBe(301);
    expect(legacy.headers.get("location")).toBe("https://cdn.test/manual.pdf");
    expect(locale).not.toHaveBeenCalled();
  });

  it("keeps the previous internal CMS route unavailable", async () => {
    expect((await proxy(req("/admin/login"))).status).toBe(404);
    expect((await proxy(req("/admin/products"))).status).toBe(404);
  });

  it("runs locale middleware for ordinary site paths when no redirect exists", async () => {
    const request = req("/en/products");
    await proxy(request);
    expect(redirect).toHaveBeenCalledWith("/en/products", "");
    expect(locale).toHaveBeenCalledWith(request);
  });
});
