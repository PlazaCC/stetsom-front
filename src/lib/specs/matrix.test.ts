import { describe, expect, it } from "vitest";
import { entriesForAttribute } from "./matrix";

describe("entriesForAttribute", () => {
  it("returns matching entries in CMS order with trimmed text", () => {
    const attributes = [
      {
        attribute_id: "voltage",
        order: 3,
        value: "  2 OHMS ",
        description: " ",
      },
      { attribute_id: "other", order: 0, value: "ignored" },
      {
        attribute_id: "voltage",
        order: 1,
        value: " 3500 W ",
        description: "  RMS  ",
      },
    ];

    expect(entriesForAttribute(attributes, "voltage")).toEqual([
      { title: "3500 W", description: "RMS" },
      { title: "2 OHMS" },
    ]);
  });

  it("drops empty titles and supports missing attribute collections", () => {
    expect(
      entriesForAttribute(
        [{ attribute_id: "voltage", order: 0, value: "  " }],
        "voltage",
      ),
    ).toEqual([]);
    expect(entriesForAttribute(undefined, "voltage")).toEqual([]);
  });
});
