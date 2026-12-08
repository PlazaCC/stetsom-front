import { describe, expect, it } from "vitest";
import { getAnalyticsDestination, isAnalyticsPreview } from "./analytics-dom";

describe("public analytics DOM metadata", () => {
  it("keeps internal destinations free of locale, query, and fragment data", () => {
    expect(
      getAnalyticsDestination(
        "https://stetsom.test/en/produtos/amplifier?utm_campaign=secret#details",
        "https://stetsom.test",
      ),
    ).toBe("/produtos/amplifier");
  });

  it("keeps only an external host or a contact link type", () => {
    expect(
      getAnalyticsDestination(
        "https://social.test/profile?token=secret",
        "https://stetsom.test",
      ),
    ).toBe("social.test");
    expect(
      getAnalyticsDestination(
        "mailto:privacy@stetsom.test",
        "https://stetsom.test",
      ),
    ).toBe("email");
    expect(
      getAnalyticsDestination("tel:+5518999999999", "https://stetsom.test"),
    ).toBe("phone");
  });

  it("excludes the CMS preview routes from public measurement", () => {
    expect(isAnalyticsPreview("/pt/preview-pagina", "")).toBe(true);
    expect(isAnalyticsPreview("/pt/produtos/amp", "?preview=true")).toBe(true);
    expect(isAnalyticsPreview("/pt/produtos/amp", "")).toBe(false);
  });
});
