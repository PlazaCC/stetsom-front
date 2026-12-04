import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { cookies } = vi.hoisted(() => ({ cookies: vi.fn() }));
vi.mock("next/headers", () => ({ cookies }));

import { POST as completeUpload } from "@/app/api/upload/complete/route";
import { POST as presignUpload } from "@/app/api/upload/route";
import { proxyAdminJsonRequest } from "./admin-json-proxy";

const options = {
  endpoint: "/api/upload",
  fallbackCode: "UPLOAD_FAILED",
  fallbackMessage: "Falha ao enviar arquivo.",
};

const request = (body: string) =>
  new Request("https://front.example.test/api/upload", {
    method: "POST",
    body,
  });

beforeEach(() => {
  vi.stubEnv("CMS_API_BASE_URL", "https://cms.example.test/");
  vi.stubGlobal("fetch", vi.fn());
  cookies.mockReset();
  cookies.mockResolvedValue({
    get: (name: string) =>
      name === "admin_token" ? { value: "admin-jwt" } : undefined,
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("proxyAdminJsonRequest", () => {
  it("rejects unauthenticated requests before forwarding their body", async () => {
    cookies.mockResolvedValue({ get: () => undefined });

    const response = await proxyAdminJsonRequest(
      request(JSON.stringify({ filename: "manual.pdf" })),
      options,
    );

    expect(response.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("forwards JSON with the admin token and returns the upstream payload", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ upload_url: "https://storage.example.test/upload" }),
    );
    const body = { filename: "manual.pdf", content_type: "application/pdf" };

    const response = await proxyAdminJsonRequest(
      request(JSON.stringify(body)),
      options,
    );

    expect(fetch).toHaveBeenCalledWith(
      "https://cms.example.test/api/upload",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: "Bearer admin-jwt",
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      upload_url: "https://storage.example.test/upload",
    });
  });

  it("sanitizes upstream failures and preserves their HTTP status", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json(
        { error: { code: "FORBIDDEN", message: "internal detail" } },
        { status: 403 },
      ),
    );

    const response = await proxyAdminJsonRequest(request("{}"), options);

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "FORBIDDEN",
        message: "Você não tem permissão para realizar esta ação.",
      },
    });
  });

  it("returns a client error for malformed JSON without contacting the API", async () => {
    const response = await proxyAdminJsonRequest(request("{"), options);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "BAD_REQUEST" },
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("returns safe server errors when the upstream request fails", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("private network detail"));

    const response = await proxyAdminJsonRequest(request("{}"), options);

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INTERNAL_ERROR" },
    });
  });
});

describe("upload route adapters", () => {
  it("keeps the presign and completion contracts on their dedicated endpoints", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        Response.json({ upload_url: "https://storage.test/upload" }),
      )
      .mockResolvedValueOnce(Response.json({ asset: { id: "asset-1" } }));

    const presign = await presignUpload(
      request(JSON.stringify({ filename: "cover.webp" })),
    );
    const complete = await completeUpload(
      request(JSON.stringify({ upload_id: "upload-1" })),
    );

    expect(fetch).toHaveBeenNthCalledWith(
      1,
      "https://cms.example.test/api/upload",
      expect.any(Object),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      "https://cms.example.test/api/upload/complete",
      expect.any(Object),
    );
    expect(presign.status).toBe(200);
    expect(complete.status).toBe(201);
  });
});
