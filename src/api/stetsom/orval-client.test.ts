import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  isAxiosError: vi.fn(),
  refreshSession: vi.fn(),
  notifySessionExpired: vi.fn(),
}));

vi.mock("axios", () => ({
  default: {
    create: () => mocks.request,
    isAxiosError: mocks.isAxiosError,
  },
}));
vi.mock("@/lib/api/session-refresh", () => ({
  refreshSession: mocks.refreshSession,
  notifySessionExpired: mocks.notifySessionExpired,
}));

import { OrvalApiError, orvalClient, toApiError } from "./orval-client";

const unauthorized = {
  response: { status: 401, data: { error: { code: "UNAUTHORIZED" } } },
};

describe("Orval client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAxiosError.mockReturnValue(false);
    mocks.refreshSession.mockResolvedValue(false);
  });

  it("maps API error codes and retains only valid string field paths", () => {
    const error = toApiError({
      response: {
        status: 400,
        data: {
          error: {
            code: "VALIDATION_ERROR",
            message: "Revise os dados.",
            fields: {
              "title.pt": "Obrigatório",
              "product-name": "Inválido",
              "bad key": "Ignorar",
              status: 42,
            },
          },
        },
      },
    });

    expect(error).toBeInstanceOf(OrvalApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Revise os dados.",
      fields: { "title.pt": "Obrigatório", "product-name": "Inválido" },
    });
  });

  it("uses safe generic messages for unknown, server, and non-object errors", () => {
    expect(
      toApiError({
        response: { status: 422, data: { error: { code: "PRIVATE_CODE" } } },
      }),
    ).toMatchObject({
      status: 422,
      code: "UNKNOWN",
      message: "Não foi possível concluir a solicitação.",
      fields: {},
    });
    expect(
      toApiError({
        response: {
          status: 503,
          data: { error: { code: "PRIVATE_CODE", message: "Hidden detail" } },
        },
      }),
    ).toMatchObject({
      status: 503,
      code: "INTERNAL_ERROR",
      message: "Não foi possível concluir a operação. Tente novamente.",
    });
    expect(toApiError(new Error("offline"))).toMatchObject({
      status: 0,
      code: "UNKNOWN",
      fields: {},
    });
  });

  it("routes API requests through the BFF and retries once after session refresh", async () => {
    mocks.isAxiosError.mockImplementation((error) => error === unauthorized);
    mocks.request
      .mockRejectedValueOnce(unauthorized)
      .mockResolvedValueOnce({ data: { items: [] } });
    mocks.refreshSession.mockResolvedValueOnce(true);

    await expect(orvalClient({ url: "/api/products" })).resolves.toEqual({
      items: [],
    });

    expect(mocks.request).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ url: "/api/bff/products" }),
    );
    expect(mocks.request).toHaveBeenCalledTimes(2);
    expect(mocks.notifySessionExpired).not.toHaveBeenCalled();
  });

  it("notifies once when refresh fails and maps the original authorization error", async () => {
    mocks.isAxiosError.mockImplementation((error) => error === unauthorized);
    mocks.request.mockRejectedValueOnce(unauthorized);
    mocks.refreshSession.mockResolvedValueOnce(false);

    await expect(orvalClient({ url: "/api/banners" })).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });
    expect(mocks.request).toHaveBeenCalledOnce();
    expect(mocks.notifySessionExpired).toHaveBeenCalledOnce();
  });

  it("notifies only for an unauthorized retry and leaves other failures alone", async () => {
    const unavailable = { response: { status: 503 } };
    mocks.isAxiosError.mockImplementation((error) => error === unauthorized);
    mocks.request
      .mockRejectedValueOnce(unauthorized)
      .mockRejectedValueOnce(unavailable);
    mocks.refreshSession.mockResolvedValueOnce(true);

    await expect(orvalClient({ url: "categories" })).rejects.toMatchObject({
      status: 503,
      code: "INTERNAL_ERROR",
    });
    expect(mocks.notifySessionExpired).not.toHaveBeenCalled();

    mocks.request.mockRejectedValueOnce(unavailable);
    await expect(orvalClient({ url: "/api/categories" })).rejects.toMatchObject(
      {
        status: 503,
      },
    );
    expect(mocks.refreshSession).toHaveBeenCalledOnce();
  });
});
