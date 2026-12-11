import { afterEach, describe, expect, it, vi } from "vitest";
import { refreshAccessToken } from "./refresh-access-token";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("refreshAccessToken", () => {
  it("posts the refresh token to the configured API", async () => {
    vi.stubEnv("CMS_API_BASE_URL", "https://api.test/");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ accessToken: "new-access-token" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(refreshAccessToken("refresh-token")).resolves.toBe(
      "new-access-token",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.test/api/auth/refresh",
      expect.objectContaining({
        method: "POST",
        body: '{"refreshToken":"refresh-token"}',
      }),
    );
  });

  it("returns null when configuration, response, or network is unavailable", async () => {
    vi.stubEnv("CMS_API_BASE_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(refreshAccessToken("refresh-token")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    vi.stubEnv("CMS_API_BASE_URL", "https://api.test");
    fetchMock.mockResolvedValueOnce({ ok: false });
    await expect(refreshAccessToken("refresh-token")).resolves.toBeNull();
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    await expect(refreshAccessToken("refresh-token")).resolves.toBeNull();
  });
});
