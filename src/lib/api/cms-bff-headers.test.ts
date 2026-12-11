import { describe, expect, it } from "vitest";
import { createCmsBffHeaders } from "./cms-bff-headers";

describe("createCmsBffHeaders", () => {
  it("adds the server secret and only a Vercel verified client IP", () => {
    const request = new Request(
      "https://site.example/api/auth/forgot-password",
      {
        headers: {
          "x-forwarded-for": "198.51.100.80",
          "x-vercel-forwarded-for": "203.0.113.4",
        },
      },
    );

    const headers = createCmsBffHeaders(request, "application/json", {
      CMS_BFF_SECRET: "a-private-server-to-server-secret",
      NODE_ENV: "production",
      VERCEL: "1",
    });

    expect(headers.get("x-cms-bff-secret")).toBe(
      "a-private-server-to-server-secret",
    );
    expect(headers.get("x-cms-client-ip")).toBe("203.0.113.4");
    expect(headers.has("x-forwarded-for")).toBe(false);
    expect(headers.get("content-type")).toBe("application/json");
  });

  it("does not forward malformed or client supplied forwarding headers", () => {
    const request = new Request("https://site.example/api/auth/setup", {
      headers: {
        "x-forwarded-for": "198.51.100.80",
        "x-vercel-forwarded-for": "attacker-value",
      },
    });

    expect(
      createCmsBffHeaders(request, undefined, {
        CMS_BFF_SECRET: "a-private-server-to-server-secret",
        NODE_ENV: "production",
        VERCEL: "1",
      }).has("x-cms-client-ip"),
    ).toBe(false);
  });

  it("ignores forwarding headers outside Vercel", () => {
    const request = new Request("http://localhost", {
      headers: { "x-vercel-forwarded-for": "203.0.113.4" },
    });
    expect(
      createCmsBffHeaders(request, undefined, { NODE_ENV: "test" }).has(
        "x-cms-client-ip",
      ),
    ).toBe(false);
  });

  it("rejects the local-only fallback in production", () => {
    expect(() =>
      createCmsBffHeaders(new Request("https://site.example"), undefined, {
        CMS_BFF_SECRET: "stetsom-local-cms-bff-secret-only",
        NODE_ENV: "production",
      }),
    ).toThrow("CMS_BFF_SECRET must use a private production value");
  });
});
