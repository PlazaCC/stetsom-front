import { describe, expect, it } from "vitest";
import { compactI18n, updateTrackedLocalizedSlugs } from "./localized-form";

describe("CMS localized form helpers", () => {
  it("trims text and omits empty optional translations", () => {
    expect(
      compactI18n({ pt: "  Privacidade  ", en: " Privacy ", es: "  " }),
    ).toEqual({
      pt: "Privacidade",
      en: "Privacy",
    });
  });

  it("updates generated slugs but preserves translations edited manually", () => {
    expect(
      updateTrackedLocalizedSlugs(
        { pt: "politica-antiga", en: "custom-privacy", es: "" },
        { pt: "Política antiga", en: "Privacy", es: "" },
        { pt: "Política nova", en: "New privacy", es: "" },
      ),
    ).toEqual({ pt: "politica-nova", en: "custom-privacy" });
  });
});
