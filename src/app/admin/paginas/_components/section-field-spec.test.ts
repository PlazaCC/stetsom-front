import { describe, expect, it } from "vitest";
import {
  findSectionDef,
  getPageSections,
  getSectionNavEntries,
  sectionIdOfTarget,
  toNavTarget,
} from "./section-field-spec";

describe("CMS page section navigation", () => {
  it("uses public page order and separates sections with multiple editorial views", () => {
    const entries = getSectionNavEntries("about", [
      "social",
      "values",
      "timeline",
      "quality",
      "hero",
    ]);

    expect(entries.map(({ id }) => id)).toEqual([
      "hero",
      "quality",
      "values:items",
      "timeline",
      "values:bases",
      "social",
    ]);
    expect(
      entries
        .find(({ id }) => id === "values:bases")
        ?.fields.map(({ key }) => key),
    ).toEqual(["basesLabel", "basesTitle", "bases"]);
  });

  it("normalizes preview targets and safely handles unknown pages or sections", () => {
    expect(toNavTarget("about", "values")).toBe("values:items");
    expect(toNavTarget("about", "values:bases")).toBe("values:bases");
    expect(sectionIdOfTarget("values:bases")).toBe("values");
    expect(getPageSections("unknown")).toEqual([]);
    expect(findSectionDef("unknown", "hero")).toBeUndefined();
    expect(getSectionNavEntries("unknown", ["missing"])).toEqual([]);
  });
});
