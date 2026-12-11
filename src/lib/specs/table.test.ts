import { describe, expect, it } from "vitest";
import {
  buildSpecSections,
  filterSpecSections,
  hasGroupedSections,
} from "./table";

describe("technical specification sections", () => {
  it("unions attributes in order across variants and retains legacy ungrouped rows", () => {
    const sections = buildSpecSections([
      {
        attributes: [
          {
            attribute_id: "power",
            attribute_name: "Potência",
            group_id: "audio",
            group_name: "Áudio",
            order: 2,
          },
          {
            attribute_id: "supply",
            attribute_name: "Alimentação",
            group_id: null,
            order: 1,
          },
        ],
      },
      {
        attributes: [
          {
            attribute_id: "power",
            attribute_name: "ignored duplicate",
            group_id: "different",
            order: 0,
          },
          {
            attribute_id: "impedance",
            attribute_name: "Impedância",
            group_id: "audio",
            order: 1,
          },
        ],
      },
    ]);

    expect(sections).toEqual([
      {
        group_id: null,
        group_name: undefined,
        rows: [{ attribute_id: "supply", attribute_name: "Alimentação" }],
      },
      {
        group_id: "audio",
        group_name: "Áudio",
        rows: [
          { attribute_id: "power", attribute_name: "Potência" },
          { attribute_id: "impedance", attribute_name: "Impedância" },
        ],
      },
    ]);
    expect(hasGroupedSections(sections)).toBe(true);
  });

  it("fills a missing group label on later occurrences and filters empty sections", () => {
    const sections = buildSpecSections([
      { attributes: [{ attribute_id: "power", group_id: "audio", order: 0 }] },
      {
        attributes: [
          {
            attribute_id: "impedance",
            group_id: "audio",
            group_name: "Áudio",
            order: 0,
          },
        ],
      },
      { attributes: [{ attribute_id: "legacy", order: 0 }] },
    ]);

    expect(sections[0].group_name).toBe("Áudio");
    expect(filterSpecSections(sections, (id) => id !== "legacy")).toEqual([
      { ...sections[0], rows: sections[0].rows },
    ]);
    expect(filterSpecSections(sections, () => false)).toEqual([]);
    expect(hasGroupedSections([{ group_id: null, rows: [] }])).toBe(false);
  });
});
