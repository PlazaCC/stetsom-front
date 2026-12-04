import { NextResponse } from "next/server";
import { describe, expect, it } from "vitest";
import {
  clearAuthCookies,
  rotateAccessTokenCookie,
  setAuthCookies,
} from "./auth-cookies";

function tokenWithExp(exp: number) {
  return `header.${btoa(JSON.stringify({ exp }))}.signature`;
}

describe("admin auth cookies", () => {
  it("sets HTTP-only access and refresh cookies with bounded lifetimes", () => {
    const response = NextResponse.next();
    const exp = Math.floor(Date.now() / 1000) + 600;
    setAuthCookies(response, {
      accessToken: tokenWithExp(exp),
      refreshToken: "refresh-token",
    });

    expect(response.cookies.get("admin_token")?.value).toContain("header.");
    expect(response.cookies.get("admin_refresh_token")?.value).toBe(
      "refresh-token",
    );
    expect(response.headers.get("set-cookie")).toContain(
      "Path=/api/auth/refresh; Max-Age=0",
    );
  });

  it("uses a safe fallback for unreadable expiry and clears both cookies", () => {
    const response = NextResponse.next();
    rotateAccessTokenCookie(response, "invalid");
    expect(response.cookies.get("admin_token")?.value).toBe("invalid");

    clearAuthCookies(response);
    expect(response.cookies.get("admin_token")?.value).toBe("");
    expect(response.cookies.get("admin_refresh_token")?.value).toBe("");
  });
});
