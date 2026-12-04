import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyAdminToken } from "./verify-admin-token";

const { jwtVerifyMock } = vi.hoisted(() => ({ jwtVerifyMock: vi.fn() }));

vi.mock("jose", () => ({ jwtVerify: jwtVerifyMock }));

beforeEach(() => jwtVerifyMock.mockReset());

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("verifyAdminToken", () => {
  it("accepts a token signed with the configured secret", async () => {
    const secret = "test-secret-that-is-long-enough-for-hmac";
    vi.stubEnv("JWT_ACCESS_SECRET", secret);
    jwtVerifyMock.mockResolvedValueOnce({ payload: { role: "ADMIN" } });

    await expect(verifyAdminToken("signed-token")).resolves.toBe(true);
    expect(jwtVerifyMock).toHaveBeenCalledWith(
      "signed-token",
      new TextEncoder().encode(secret),
    );
  });

  it("rejects missing secrets and invalid signatures", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("JWT_ACCESS_SECRET", "");
    await expect(verifyAdminToken("token")).resolves.toBe(false);
    expect(error).toHaveBeenCalledOnce();

    vi.stubEnv("JWT_ACCESS_SECRET", "another-secret-with-sufficient-length");
    jwtVerifyMock.mockRejectedValueOnce(new Error("invalid signature"));
    await expect(verifyAdminToken("not-a-jwt")).resolves.toBe(false);
  });
});
