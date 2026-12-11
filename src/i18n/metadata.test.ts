import { describe, expect, it, vi } from "vitest";

const { getPathname } = vi.hoisted(() => ({
  getPathname: vi.fn(
    ({ locale, href }: { locale: string; href: { pathname: string } }) =>
      "/" + locale + href.pathname,
  ),
}));
vi.mock("@/i18n/navigation", () => ({ getPathname }));

import {
  absoluteLocalizedLanguages,
  absoluteLocalizedUrl,
  buildLocalizedAlternates,
  localizedPath,
  localizedSlug,
} from "./metadata";

describe("localized metadata helpers", () => {
  it("falls back to Portuguese when a translated slug is not available", () => {
    expect(
      localizedSlug({ pt: "amplificador", es: "amplificador-es" }, "en"),
    ).toBe("amplificador");
    expect(localizedSlug({ pt: "amplificador", en: "amplifier" }, "en")).toBe(
      "amplifier",
    );
  });

  it("uses next-intl route translations and parameterized paths", () => {
    expect(localizedPath("en", { pathname: "/produtos" })).toBe("/en/produtos");
    expect(getPathname).toHaveBeenCalledWith({
      locale: "en",
      href: { pathname: "/produtos" },
    });
  });

  it("builds canonical and alternate links from the selected locale", () => {
    const hrefForLocale = () => ({ pathname: "/produtos" as const });

    expect(buildLocalizedAlternates("en-US", hrefForLocale)).toEqual({
      canonical: "/en/produtos",
      languages: {
        "pt-BR": "/pt-BR/produtos",
        en: "/en/produtos",
        es: "/es/produtos",
      },
    });
    expect(buildLocalizedAlternates("es", hrefForLocale, ["es"])).toEqual({
      canonical: "/es/produtos",
      languages: { es: "/es/produtos" },
    });
  });

  it("composes absolute localized URLs without changing the route path", () => {
    expect(
      absoluteLocalizedUrl("https://stetsom.example", "en", {
        pathname: "/sobre",
      }),
    ).toBe("https://stetsom.example/en/sobre");
    expect(
      absoluteLocalizedLanguages("https://stetsom.example", () => ({
        pathname: "/sobre",
      })),
    ).toEqual({
      "pt-BR": "https://stetsom.example/pt-BR/sobre",
      en: "https://stetsom.example/en/sobre",
      es: "https://stetsom.example/es/sobre",
    });
  });
});
