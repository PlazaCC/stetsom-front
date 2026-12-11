import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { getCookie, mockRequest, getBase, sanitize, toError, sentryError } =
  vi.hoisted(() => ({
    getCookie: vi.fn(() => ({ value: "token-1" })),
    mockRequest: vi.fn(),
    getBase: vi.fn(() => "https://cms.test"),
    sanitize: vi.fn((value: unknown) => value),
    toError: vi.fn(() => Response.json({ error: "internal" }, { status: 500 })),
    sentryError: vi.fn(),
  }));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: getCookie })),
}));
vi.mock("@/lib/mock/handlers", () => ({ handleMockRequest: mockRequest }));
vi.mock("@/lib/api/route-utils", () => ({
  getCmsApiBaseUrl: getBase,
  sanitizeUpstreamError: sanitize,
  toErrorResponse: toError,
}));
vi.mock("@sentry/nextjs", () => ({ logger: { error: sentryError } }));

import { DELETE, GET, POST } from "./route";

const context = (path: string[] = ["products"]) => ({
  params: Promise.resolve({ path }),
});
const request = (
  method = "GET",
  options: ConstructorParameters<typeof NextRequest>[1] = {},
) =>
  new NextRequest("http://localhost/api/bff/products?q=x", {
    method,
    ...options,
  });

describe("CMS BFF passthrough", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("USE_MOCK_DATA", "0");
    vi.unstubAllGlobals();
    getCookie.mockReset().mockReturnValue({ value: "token-1" });
    mockRequest.mockReset();
    getBase.mockClear();
    sanitize.mockReset().mockImplementation((value) => value);
    toError.mockClear();
    sentryError.mockClear();
  });

  it("rejects path traversal and serves demo reads and no-op mutations", async () => {
    const invalid = await GET(request(), context(["..", "users"]));
    expect(invalid.status).toBe(400);
    vi.stubEnv("USE_MOCK_DATA", "1");
    mockRequest.mockReturnValue({ id: "p1" });
    expect(await (await GET(request(), context())).json()).toEqual({
      id: "p1",
    });
    mockRequest.mockReturnValue(null);
    expect((await GET(request(), context())).status).toBe(404);
    expect(
      await (await POST(request("POST", { body: "{}" }), context())).json(),
    ).toEqual({ _mock: true });
  });

  it("serves taxonomy and applies CMS filters before paginating demo products", async () => {
    const { handleMockRequest } = await vi.importActual<
      typeof import("@/lib/mock/handlers")
    >("@/lib/mock/handlers");
    vi.stubEnv("USE_MOCK_DATA", "1");
    mockRequest.mockImplementation(handleMockRequest);
    const categoriesResponse = await GET(
      new NextRequest("http://localhost/api/bff/categories/admin"),
      context(["categories", "admin"]),
    );

    expect(categoriesResponse.status).toBe(200);
    const categories = await categoriesResponse.json();
    const amps = categories.find(
      ({ name }: { name: { pt: string } }) => name.pt === "Amplificadores",
    );
    const vulcan = amps.lines.find(
      ({ name }: { name: { pt: string } }) => name.pt === "Vulcan",
    );
    const query = new URLSearchParams({
      category_id: amps.id,
      line_id: vulcan.line_id,
      is_discontinued: "false",
      sort: "name",
      pageSize: "1",
    });
    const getPage = async (page: string) => {
      query.set("page", page);
      const response = await GET(
        new NextRequest(`http://localhost/api/bff/products/admin?${query}`),
        context(["products", "admin"]),
      );
      expect(response.status).toBe(200);
      return response.json();
    };

    const first = await getPage("1");
    const second = await getPage("2");
    expect(first.total).toBeGreaterThan(1);
    expect(first.totalPages).toBe(first.total);
    expect(first.items).toEqual([
      expect.objectContaining({
        category_id: amps.id,
        line_id: vulcan.line_id,
      }),
    ]);
    expect(second.total).toBe(first.total);
    expect(second.items[0].id).not.toBe(first.items[0].id);
    const firstName = first.items[0].name as string;
    expect(
      firstName.localeCompare(second.items[0].name, "pt-BR", {
        sensitivity: "base",
      }),
    ).toBeLessThanOrEqual(0);
  });

  it("serves the invitation contract in demo mode", async () => {
    const { handleMockRequest } = await vi.importActual<
      typeof import("@/lib/mock/handlers")
    >("@/lib/mock/handlers");
    vi.stubEnv("USE_MOCK_DATA", "1");
    mockRequest.mockImplementation(handleMockRequest);
    const invitations = context(["users", "invitations"]);
    const list = await GET(request(), invitations);
    expect(list.status).toBe(200);
    expect(await list.json()).toEqual({ items: [] });

    const created = await POST(
      request("POST", {
        body: JSON.stringify({ email: "editor@example.test" }),
      }),
      invitations,
    );
    expect(created.status).toBe(200);
    expect(created.headers.get("cache-control")).toBe("no-store");
    const { activationUrl, expiresAt } = await created.json();
    expect(new URL(activationUrl).hostname).toBe("example.invalid");
    expect(Date.parse(expiresAt)).toBeGreaterThan(Date.now());

    const removed = await DELETE(
      request("DELETE"),
      context(["users", "invitations", "demo"]),
    );
    expect(removed.status).toBe(204);
  });

  it("forwards auth, locale, query, and mutation body to the upstream API", async () => {
    const fetchMock = vi.fn(async () => Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(
      request("POST", {
        headers: {
          "content-type": "application/json",
          "accept-language": "es",
          "content-length": "2",
        },
        body: "{}",
      }),
      context(["products", "p1"]),
    );
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://cms.test/api/products/p1?q=x",
      expect.objectContaining({
        method: "POST",
        body: "{}",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          "Accept-Language": "es",
          "Content-Type": "application/json",
          Authorization: "Bearer token-1",
        },
      }),
    );
  });

  it("forwards system health routes to the API liveness namespace", async () => {
    const fetchMock = vi.fn(async () => Response.json({ status: "ok" }));
    vi.stubGlobal("fetch", fetchMock);
    const response = await GET(
      new NextRequest("http://localhost/api/bff/health/details?refresh=true"),
      context(["health", "details"]),
    );
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://cms.test/health/details?refresh=true",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Bearer token-1",
        }),
      }),
    );
  });

  it("serves clearly labeled health fixtures in CMS demo mode", async () => {
    const { handleMockRequest } = await vi.importActual<
      typeof import("@/lib/mock/handlers")
    >("@/lib/mock/handlers");
    vi.stubEnv("USE_MOCK_DATA", "1");
    mockRequest.mockImplementation(handleMockRequest);

    const details = await GET(
      new NextRequest("http://localhost/api/bff/health/details?refresh=true"),
      context(["health", "details"]),
    );
    const body = await details.json();

    expect(details.status).toBe(200);
    expect(body).toEqual(
      expect.objectContaining({
        _mock: true,
        checks: expect.arrayContaining([
          expect.objectContaining({ name: "Banco de dados" }),
        ]),
      }),
    );
  });

  it("limits oversized multipart uploads without reading the body", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(
      request("POST", {
        headers: {
          "content-type": "multipart/form-data; boundary=x",
          "content-length": "10000001",
        },
        body: "ignored",
      }),
      context(),
    );
    expect(response.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("streams multipart requests and forwards no-content response headers", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(null, {
          status: 204,
          headers: {
            "x-request-id": "request-1",
            "content-disposition": "attachment; filename=x",
          },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const upload = request("POST", {
      headers: { "content-type": "multipart/form-data; boundary=x" },
      body: "--x--",
    });
    const response = await POST(upload, context());
    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ body: upload.body, duplex: "half" }),
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("x-request-id")).toBe("request-1");
    expect(response.headers.get("content-disposition")).toContain("attachment");
  });

  it("sanitizes upstream JSON errors, records server failures, and preserves binary downloads", async () => {
    const errorPayload = { message: "internal" };
    sanitize.mockReturnValue({ code: "SAFE" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json(errorPayload, {
          status: 500,
          headers: { "x-ratelimit-remaining": "3" },
        }),
      ),
    );
    const failed = await GET(request(), context());
    expect(failed.status).toBe(500);
    expect(await failed.json()).toEqual({ code: "SAFE" });
    expect(sentryError).toHaveBeenCalledOnce();
    expect(failed.headers.get("x-ratelimit-remaining")).toBe("3");

    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { "content-type": "application/vnd.test" },
          }),
      ),
    );
    const binary = await GET(request(), context());
    expect(binary.headers.get("content-type")).toBe("application/vnd.test");
    expect([...new Uint8Array(await binary.arrayBuffer())]).toEqual([1, 2, 3]);
  });

  it("converts exceptions raised while forwarding into the shared error response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    expect((await DELETE(request("DELETE"), context())).status).toBe(500);
    expect(toError).toHaveBeenCalledOnce();
  });
});
