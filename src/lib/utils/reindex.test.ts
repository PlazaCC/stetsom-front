import { describe, expect, it } from "vitest";
import { reindexByOrder } from "./reindex";

describe("reindexByOrder", () => {
  it("assigns stable sequential positions without mutating items", () => {
    const source = [
      { id: "a", order: 8 },
      { id: "b", order: 3 },
    ];
    expect(reindexByOrder(source)).toEqual([
      { id: "a", order: 0 },
      { id: "b", order: 1 },
    ]);
    expect(source.map((item) => item.order)).toEqual([8, 3]);
  });
});
