import { describe, expect, it } from "vitest";
import type { FeaturedTabConfig } from "@/api/stetsom/model";
import type { FieldSpec } from "./section-field-spec";
import {
  featuredTabError,
  hasInvalidFeaturedTabs,
} from "./featured-tabs-validation";

const field: FieldSpec = {
  kind: "featured-tabs",
  key: "tabs",
  label: "Produtos em destaque",
};

describe("featured product tab validation", () => {
  it("requires a category and at least one product for visible manual tabs", () => {
    expect(featuredTabError({ category_id: "", product_ids: [] })).toBe(
      "Selecione uma categoria.",
    );
    expect(
      featuredTabError({
        category_id: "category-1",
        mode: "manual",
        product_ids: [],
      }),
    ).toContain("Adicione ao menos 1 produto");
    expect(
      featuredTabError({
        category_id: "category-1",
        mode: "recent",
        product_ids: [],
      }),
    ).toBeNull();
    expect(
      featuredTabError({
        category_id: "category-1",
        hidden: true,
        mode: "manual",
        product_ids: [],
      }),
    ).toBeNull();
  });

  it("detects invalid saved tabs only on featured-tab fields", () => {
    const invalidTab: FeaturedTabConfig = {
      category_id: "category-1",
      mode: "manual",
      product_ids: [],
    };
    expect(hasInvalidFeaturedTabs([field], { tabs: [invalidTab] })).toBe(true);
    expect(
      hasInvalidFeaturedTabs([field], {
        tabs: [{ ...invalidTab, mode: "recent" }],
      }),
    ).toBe(false);
    expect(
      hasInvalidFeaturedTabs(
        [{ kind: "text", key: "title", label: "Título" }],
        { title: "x" },
      ),
    ).toBe(false);
  });
});
