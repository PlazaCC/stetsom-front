import { afterEach, describe, expect, it, vi } from "vitest";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));
vi.mock("@sentry/nextjs", () => ({ captureException }));

import {
  ensureFound,
  getCmsApiBaseUrl,
  HttpError,
  notFoundResponse,
  readUpstreamError,
  sanitizeUpstreamError,
  toErrorResponse,
  unauthorizedResponse,
} from "./route-utils";

afterEach(() => {
  vi.unstubAllEnvs();
  captureException.mockReset();
});

describe("CMS API route helpers", () => {
  it("resolves a local default and validates configured API URLs", () => {
    vi.stubEnv("CMS_API_BASE_URL", "");
    expect(getCmsApiBaseUrl()).toBe("http://localhost:3333");
    vi.stubEnv("CMS_API_BASE_URL", "https://api.example.test/");
    expect(getCmsApiBaseUrl()).toBe("https://api.example.test");
    vi.stubEnv("CMS_API_BASE_URL", "ftp://api.example.test");
    expect(() => getCmsApiBaseUrl()).toThrow("CMS_API_BASE_URL inválido");
  });

  it("rejects HTTP for remote upstreams and Vercel deployments", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("CMS_API_BASE_URL", "http://api.example.test");
    expect(() => getCmsApiBaseUrl()).toThrow("Use HTTPS");
    vi.stubEnv("CMS_API_BASE_URL", "http://127.0.0.1:3333/");
    expect(getCmsApiBaseUrl()).toBe("http://127.0.0.1:3333");
    vi.stubEnv("VERCEL", "1");
    expect(() => getCmsApiBaseUrl()).toThrow("Use HTTPS");
  });

  it("creates standard HTTP responses and raises a not-found error for null values", async () => {
    const missing = notFoundResponse("Registro ausente");
    expect(missing.status).toBe(404);
    await expect(missing.json()).resolves.toEqual({
      error: { code: "NOT_FOUND", message: "Registro ausente" },
    });
    expect(unauthorizedResponse().status).toBe(401);
    expect(ensureFound("found")).toBe("found");
    expect(() => ensureFound(undefined)).toThrow(HttpError);
  });

  it("maps safe upstream errors and falls back for unknown or malformed bodies", async () => {
    const safe = await readUpstreamError(
      Response.json({
        error: { code: "NOT_FOUND", message: "private detail" },
      }),
      "UPSTREAM_FAILURE",
      "Falha temporária",
    );
    expect(safe).toEqual({
      code: "NOT_FOUND",
      message: "Recurso não encontrado.",
    });

    const plain = await readUpstreamError(
      new Response("not json", { headers: { "content-type": "text/plain" } }),
      "UPSTREAM_FAILURE",
      "Falha temporária",
    );
    expect(plain).toEqual({
      code: "UPSTREAM_FAILURE",
      message: "Falha temporária",
    });

    const malformed = await readUpstreamError(
      new Response("{", { headers: { "content-type": "application/json" } }),
      "UPSTREAM_FAILURE",
      "Falha temporária",
    );
    expect(malformed).toEqual(plain);
  });

  it("sanitizes codes and only exposes valid validation field messages", () => {
    expect(
      sanitizeUpstreamError({
        error: {
          code: "VALIDATION_ERROR",
          fields: { "name.pt": "Obrigatório", "bad key": "oculto", count: 4 },
        },
      }),
    ).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Revise os dados enviados.",
        fields: { "name.pt": "Obrigatório" },
      },
    });
    expect(
      sanitizeUpstreamError({
        error: { code: "SECRET", message: "do not leak" },
      }),
    ).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Não foi possível concluir a operação. Tente novamente.",
      },
    });
  });

  it("preserves safe field details for known conflict errors", () => {
    expect(
      sanitizeUpstreamError({
        error: {
          code: "CONFLICT",
          message: "internal detail",
          fields: {
            slug: "Slug: valor já utilizado.",
            "internal column": "must not pass",
          },
        },
      }),
    ).toEqual({
      error: {
        code: "CONFLICT",
        message:
          "Não foi possível concluir porque os dados entram em conflito.",
        fields: { slug: "Slug: valor já utilizado." },
      },
    });
  });

  it("serializes known errors and reports unexpected errors to Sentry", async () => {
    const known = toErrorResponse(new HttpError(409, "CONFLICT", "Conflito"));
    expect(known.status).toBe(409);
    await expect(known.json()).resolves.toEqual({
      error: { code: "CONFLICT", message: "Conflito" },
    });

    const unexpected = new Error("sensitive detail");
    const response = toErrorResponse(unexpected);
    expect(response.status).toBe(500);
    expect(captureException).toHaveBeenCalledWith(unexpected);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Não foi possível concluir a operação. Tente novamente.",
      },
    });
  });
});
