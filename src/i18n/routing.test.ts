import { describe, expect, it } from "vitest";
import { routing } from "./routing";

describe("localized route configuration", () => {
  it("keeps the configured locales, default and translated catalog paths", () => {
    expect(routing.locales).toEqual(["pt-BR", "en", "es"]);
    expect(routing.defaultLocale).toBe("pt-BR");
    expect(routing.localePrefix).toBe("as-needed");
    expect(routing.pathnames["/produtos"]).toEqual({
      "pt-BR": "/produtos",
      en: "/products",
      es: "/productos",
    });
    expect(routing.pathnames["/produto/[slug]"]).toEqual({
      "pt-BR": "/produto/[slug]",
      en: "/product/[slug]",
      es: "/producto/[slug]",
    });
  });
});
