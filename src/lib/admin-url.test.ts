import { describe, expect, it } from "vitest";
import {
  adminHref,
  getAdminPath,
  internalAdminPath,
  isAdminSlugValid,
} from "./admin-url";

describe("CMS route configuration", () => {
  it("accepts a valid custom slug and the default", () => {
    expect(isAdminSlugValid("painel-web")).toBe(true);
    expect(isAdminSlugValid("editores-2026")).toBe(true);
  });

  it.each([
    "",
    "ab",
    "Admin",
    "admin",
    "api",
    "_next",
    "pt-br",
    "products",
    "preview-produto",
    "preview-pagina",
    "has--double-hyphen",
    "-leading",
    "trailing-",
    "a".repeat(41),
    "has/slash",
  ])("rejects reserved or malformed slug %s", (slug) => {
    expect(isAdminSlugValid(slug)).toBe(false);
  });

  it("translates internal routes to and from the configured public path", () => {
    expect(adminHref("/admin/produtos/sku-1", "/editores/produtos")).toBe(
      "/editores/produtos/sku-1",
    );
    expect(internalAdminPath("/editores/produtos/sku-1")).toBe(
      "/admin/produtos/sku-1",
    );
    expect(getAdminPath("/editores/login")).toBe("/editores");
  });

  it("uses the visible first path segment for browser navigation", () => {
    window.history.replaceState({}, "", "/editores/produtos");

    expect(adminHref("/admin/login")).toBe("/editores/login");
  });
});
