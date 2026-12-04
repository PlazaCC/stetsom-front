import { describe, expect, it } from "vitest";
import { flattenSections, toSections } from "./spec-table";
import { newSpec, type WizardSpec } from "./wizard-store";

function spec(
  id: string,
  order: number,
  group_id: string,
  attribute_id = "",
): WizardSpec {
  return { ...newSpec(order, group_id), id, attribute_id, value: { pt: id } };
}

describe("product specification sections", () => {
  it("groups sorted lines by section and attribute while keeping unset rows independent", () => {
    const sections = toSections([
      spec("line-b", 3, "power", "voltage"),
      spec("pending-2", 2, "power"),
      spec("line-a", 1, "power", "voltage"),
      spec("pending-1", 0, "power"),
      spec("other", 4, "audio", "impedance"),
    ]);

    expect(sections.map((section) => section.group_id)).toEqual([
      "power",
      "audio",
    ]);
    expect(sections[0]?.rows.map((row) => row.key)).toEqual([
      "pending-1",
      "voltage",
      "pending-2",
    ]);
    expect(sections[0]?.rows[1]?.specs.map((line) => line.id)).toEqual([
      "line-a",
      "line-b",
    ]);
  });

  it("flattens rows into dense order and uses the enclosing section as group", () => {
    const sections = toSections([
      spec("second", 8, "power", "voltage"),
      spec("first", 4, "power", "voltage"),
      spec("other-group", 2, "audio", "impedance"),
    ]);

    expect(
      flattenSections(sections).map(({ id, group_id, order }) => ({
        id,
        group_id,
        order,
      })),
    ).toEqual([
      { id: "other-group", group_id: "audio", order: 0 },
      { id: "first", group_id: "power", order: 1 },
      { id: "second", group_id: "power", order: 2 },
    ]);
  });
});
