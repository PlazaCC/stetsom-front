import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  token: "admin-token" as string | undefined,
  acceptLanguage: "pt-BR,pt;q=0.9" as string | null,
  mockResult: null as unknown,
  handleMock: vi.fn(),
  logError: vi.fn(),
  toApiError: vi.fn(),
}));
vi.mock("axios", () => ({ default: { create: () => mocks.request } }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (mocks.token ? { value: mocks.token } : undefined),
  }),
  headers: async () => ({ get: () => mocks.acceptLanguage }),
}));
vi.mock("@sentry/nextjs", () => ({ logger: { error: mocks.logError } }));
vi.mock("@/lib/mock/handlers", () => ({ handleMockRequest: mocks.handleMock }));
vi.mock("./orval-client", () => ({
  OrvalApiError: class OrvalApiError extends Error {
    constructor(
      readonly status: number,
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  },
  toApiError: mocks.toApiError,
}));

import { serverOrvalClient } from "./orval-server";

describe("serverOrvalClient", () => {
  beforeEach(() => {
    vi.stubEnv("USE_MOCK_DATA", "0");
    mocks.token = "admin-token";
    mocks.acceptLanguage = "pt-BR,pt;q=0.9";
    mocks.request.mockReset().mockResolvedValue({ data: { ok: true } });
    mocks.handleMock.mockReset().mockReturnValue(null);
    mocks.logError.mockReset();
    mocks.toApiError
      .mockReset()
      .mockReturnValue({ status: 500, code: "INTERNAL_ERROR" });
  });

  it("forwards server session and locale headers to the API", async () => {
    await expect(
      serverOrvalClient({
        url: "/api/products",
        method: "GET",
        headers: { "x-request-id": "req-1" },
      }),
    ).resolves.toEqual({ ok: true });
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: {
          "x-request-id": "req-1",
          Authorization: "Bearer admin-token",
          "Accept-Language": "pt-BR,pt;q=0.9",
        },
      }),
    );
  });

  it("omits unavailable credentials and language and logs only upstream failures", async () => {
    mocks.token = undefined;
    mocks.acceptLanguage = null;
    await serverOrvalClient({ url: "/api/categories" });
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({ headers: {} }),
    );
    mocks.request.mockRejectedValueOnce(new Error("upstream"));
    await expect(
      serverOrvalClient({ url: "/api/products/1", method: "PATCH" }),
    ).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
    expect(mocks.logError).toHaveBeenCalledWith(
      "Upstream API request failed",
      expect.objectContaining({
        http_method: "PATCH",
        request_path: "/api/products/1",
      }),
    );
    mocks.toApiError.mockReturnValueOnce({ status: 404, code: "NOT_FOUND" });
    mocks.request.mockRejectedValueOnce(new Error("not found"));
    await expect(
      serverOrvalClient({ url: "/api/missing" }),
    ).rejects.toMatchObject({ status: 404 });
    expect(mocks.logError).toHaveBeenCalledTimes(1);
  });

  it("uses mock handlers for GET requests and returns empty success for writes", async () => {
    vi.stubEnv("USE_MOCK_DATA", "1");
    mocks.handleMock.mockReturnValueOnce({ items: [1] });
    await expect(
      serverOrvalClient({
        url: "/api/products",
        method: "get",
        params: { page: 2, empty: "", absent: null },
      }),
    ).resolves.toEqual({ items: [1] });
    expect(mocks.handleMock).toHaveBeenCalledWith(
      ["products"],
      new URLSearchParams("page=2"),
    );
    await expect(
      serverOrvalClient({ url: "/api/products", method: "POST" }),
    ).resolves.toEqual({});
    await expect(
      serverOrvalClient({ url: "/api/missing", method: "GET" }),
    ).rejects.toMatchObject({ code: "MOCK_NOT_FOUND", status: 404 });
  });
});
