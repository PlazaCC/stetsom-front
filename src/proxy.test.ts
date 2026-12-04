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

import { proxy } from "./proxy";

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

  it("leaves login accessible and accepts valid admin sessions", async () => {
    expect(
      (await proxy(req("/admin/login"))).headers.get("location"),
    ).toBeNull();
    verify.mockResolvedValue(true);
    expect(
      (
        await proxy(req("/admin/products", { admin_token: "access" }))
      ).headers.get("x-middleware-next"),
    ).toBe("1");
    expect(verify).toHaveBeenCalledWith("access");
  });

  it("renews an expired access token before redirecting unauthenticated users", async () => {
    refresh.mockResolvedValueOnce("renewed-token");
    const renewed = await proxy(
      req("/admin/products", { admin_refresh_token: "refresh" }),
    );
    expect(renewed.headers.get("x-middleware-next")).toBe("1");
    expect(rotate).toHaveBeenCalledWith(expect.anything(), "renewed-token");
    const redirected = await proxy(req("/admin/products"));
    expect(redirected.headers.get("location")).toContain(
      "/admin/login?redirect=%2Fadmin%2Fproducts",
    );
  });

  it("accepts mock admin cookies and resolves legacy redirects before locale middleware", async () => {
    vi.stubEnv("USE_MOCK_DATA", "1");
    expect(
      (
        await proxy(req("/admin/products", { admin_token: "demo" }))
      ).headers.get("x-middleware-next"),
    ).toBe("1");
    redirect.mockResolvedValue("https://cdn.test/manual.pdf");
    const legacy = await proxy(req("/manual.pdf"));
    expect(legacy.status).toBe(301);
    expect(legacy.headers.get("location")).toBe("https://cdn.test/manual.pdf");
    expect(locale).not.toHaveBeenCalled();
  });

  it("runs locale middleware for ordinary site paths when no redirect exists", async () => {
    const request = req("/en/products");
    await proxy(request);
    expect(redirect).toHaveBeenCalledWith("/en/products", "");
    expect(locale).toHaveBeenCalledWith(request);
  });
});
