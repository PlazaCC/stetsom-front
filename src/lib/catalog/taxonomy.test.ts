import type { PublicCategory, PublicLine } from "@/api/stetsom/model";
import { describe, expect, it } from "vitest";
import {
  findCategoryByLocalizedSlug,
  findLineByLocalizedSlug,
  localizedSlugValues,
  localizedTaxonomySlug,
  resolveLocalizedTaxonomy,
} from "./taxonomy";

const line = {
  localized_slugs: { pt: "linha", en: "line" },
} as PublicLine;
const category = {
  localized_slugs: { pt: "categoria", en: "category" },
  lines: [line],
} as PublicCategory;

describe("localized taxonomy", () => {
  it("falls back to Portuguese and lists only non-empty localized slugs", () => {
    expect(localizedTaxonomySlug(category.localized_slugs, "es")).toBe(
      "categoria",
    );
    expect(localizedTaxonomySlug(category.localized_slugs, "en")).toBe(
      "category",
    );
    expect(
      localizedSlugValues({ pt: "produto", en: "", es: undefined }),
    ).toEqual(["produto"]);
  });

  it("finds categories and lines by the selected locale", () => {
    expect(findCategoryByLocalizedSlug([category], "category", "en")).toBe(
      category,
    );
    expect(findLineByLocalizedSlug([line], "line", "en")).toBe(line);
    expect(
      findLineByLocalizedSlug([line], "inexistente", "pt-BR"),
    ).toBeUndefined();
  });

  it("resolves older locale aliases so routes can redirect to the active locale", () => {
    expect(findCategoryByLocalizedSlug([category], "categoria", "en")).toBe(
      category,
    );
    expect(findLineByLocalizedSlug([line], "linha", "en")).toBe(line);
  });

  it("resolves optional lines and rejects unknown taxonomy paths", () => {
    expect(resolveLocalizedTaxonomy([category], "categoria")).toEqual({
      category,
      line: undefined,
    });
    expect(resolveLocalizedTaxonomy([category], "categoria", "linha")).toEqual({
      category,
      line,
    });
    expect(
      resolveLocalizedTaxonomy([category], "categoria", "missing"),
    ).toBeNull();
    expect(resolveLocalizedTaxonomy([category], "missing")).toBeNull();
  });
});
