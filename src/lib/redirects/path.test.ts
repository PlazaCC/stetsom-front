import { describe, expect, it } from "vitest";
import { isReservedRedirectPath, normalizeRedirectPath } from "./path";

describe("redirect path rules", () => {
  it("normalizes path casing and slashes without changing query values", () => {
    expect(normalizeRedirectPath("  Produto/Amplificador/?Mode=On  ")).toBe(
      "/produto/amplificador?Mode=On",
    );
    expect(normalizeRedirectPath("/")).toBe("/");
  });

  it("blocks reserved route roots and descendants only", () => {
    expect(isReservedRedirectPath("/admin/users?tab=1")).toBe(true);
    expect(isReservedRedirectPath("/produto/amplificador")).toBe(true);
    expect(isReservedRedirectPath("/produtos-antigos")).toBe(false);
    expect(isReservedRedirectPath("/campanha")).toBe(false);
  });
});
