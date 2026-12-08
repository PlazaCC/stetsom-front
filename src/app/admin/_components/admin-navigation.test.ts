import { describe, expect, it } from "vitest";
import {
  BOTTOM_NAV,
  getDashboardShortcuts,
  MAIN_NAV,
} from "./admin-navigation";

describe("CMS navigation shortcuts", () => {
  it("derives every dashboard shortcut from the sidebar navigation", () => {
    const shortcuts = getDashboardShortcuts("ADMIN");
    const navigationLeaves = [...MAIN_NAV, ...BOTTOM_NAV].flatMap(
      (node) => node.children ?? [node],
    );

    expect(shortcuts.length).toBeGreaterThan(15);
    expect(new Set(shortcuts.map(({ href }) => href)).size).toBe(
      shortcuts.length,
    );
    for (const shortcut of shortcuts) {
      expect(navigationLeaves).toContainEqual(
        expect.objectContaining({
          href: shortcut.href,
          label: shortcut.label,
          dashboardShortcut: true,
        }),
      );
    }
  });

  it("includes all content and settings areas and excludes operational links", () => {
    const shortcuts = getDashboardShortcuts("ADMIN");
    const destinations = shortcuts.map(({ href }) => href);

    expect(destinations).toEqual(
      expect.arrayContaining([
        "/admin/paginas-legais",
        "/admin/atributos",
        "/admin/grupos-atributos",
        "/admin/configuracoes/analytics",
        "/admin/configuracoes/privacidade",
      ]),
    );
    expect(destinations).not.toContain("/admin/saude");
    expect(destinations).not.toContain("/admin/historico");
  });

  it("hides destinations the API denies to editors", () => {
    const destinations = getDashboardShortcuts("EDITOR").map(
      ({ href }) => href,
    );

    expect(destinations).toContain("/admin/analytics");
    expect(destinations).toContain("/admin/paginas-legais");
    expect(destinations).not.toContain("/admin/saude");
    expect(destinations).not.toContain("/admin/parceiros");
    expect(destinations).not.toContain("/admin/usuarios");
    expect(destinations).not.toContain("/admin/configuracoes/analytics");
    expect(destinations).not.toContain("/admin/configuracoes/privacidade");
  });

  it("shows Analytics and cookie settings to both administrator roles", () => {
    for (const role of ["ADMIN", "SUPER_ADMIN"] as const) {
      const destinations = getDashboardShortcuts(role).map(({ href }) => href);

      expect(destinations).toContain("/admin/configuracoes/analytics");
      expect(destinations).toContain("/admin/configuracoes/privacidade");
    }
  });
});
