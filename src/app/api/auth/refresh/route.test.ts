import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieGet, rotate, getBase, readError, errorResponse } = vi.hoisted(
  () => ({
    cookieGet: vi.fn(),
    rotate: vi.fn(),
    getBase: vi.fn(() => "https://cms.test"),
    readError: vi.fn(async () => ({
      code: "REFRESH_FAILED",
      message: "expired",
    })),
    errorResponse: vi.fn(() =>
      Response.json({ error: "internal" }, { status: 500 }),
    ),
  }),
);
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: cookieGet })),
}));
vi.mock("@/lib/api/auth-cookies", () => ({ rotateAccessTokenCookie: rotate }));
vi.mock("@/lib/api/route-utils", () => ({
  getCmsApiBaseUrl: getBase,
  readUpstreamError: readError,
  toErrorResponse: errorResponse,
  unauthorizedResponse: (message: string) =>
    Response.json({ error: message }, { status: 401 }),
}));

import { POST } from "./route";

describe("POST /api/auth/refresh", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cookieGet.mockReset();
    rotate.mockReset();
    getBase.mockClear();
    readError.mockClear();
    errorResponse.mockClear();
    vi.stubEnv("USE_MOCK_DATA", "0");
  });

  it("rejects a missing refresh cookie", async () => {
    cookieGet.mockReturnValue(undefined);
    const response = await POST();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Refresh token ausente." });
  });

  it("rotates a mock access cookie without calling the CMS", async () => {
    cookieGet.mockReturnValue({ value: "refresh" });
    vi.stubEnv("USE_MOCK_DATA", "1");
    const response = await POST();
    expect(response.status).toBe(200);
    expect(rotate).toHaveBeenCalledWith(expect.anything(), "mock-access-token");
  });

  it("forwards refresh credentials and handles successful upstream responses", async () => {
    cookieGet.mockReturnValue({ value: "refresh" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ accessToken: "access" })),
    );
    const response = await POST();
    expect(response.status).toBe(200);
    expect(fetch).toHaveBeenCalledWith(
      "https://cms.test/api/auth/refresh",
      expect.objectContaining({
        method: "POST",
        cache: "no-store",
        body: JSON.stringify({ refreshToken: "refresh" }),
      }),
    );
    expect(rotate).toHaveBeenCalledWith(expect.anything(), "access");
  });

  it("preserves upstream failure status and converts unexpected errors", async () => {
    cookieGet.mockReturnValue({ value: "refresh" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 401 })),
    );
    expect((await POST()).status).toBe(401);
    expect(readError).toHaveBeenCalledWith(
      expect.anything(),
      "UNAUTHORIZED",
      "Sessão expirada.",
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network");
      }),
    );
    expect((await POST()).status).toBe(500);
    expect(errorResponse).toHaveBeenCalledOnce();
  });
});
