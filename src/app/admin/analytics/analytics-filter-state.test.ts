import { describe, expect, it } from "vitest";
import {
  parseAnalyticsFilters,
  serializeAnalyticsFilters,
} from "./analytics-filter-state";

const defaults = { from: "2026-11-01", to: "2026-11-30" };

describe("Analytics URL filter state", () => {
  it("restores valid global and report filters and serializes a shareable URL query", () => {
    const filters = parseAnalyticsFilters(
      "?from=2026-10-01&to=2026-10-31&locale=pt&deviceType=mobile&event=material_download&groupBy=productId&productId=amp-1&campaign=launch",
      defaults,
    );

    expect(filters.from).toBe("2026-10-01");
    expect(filters.to).toBe("2026-10-31");
    expect(filters.event).toBe("material_download");
    expect(filters.groupBy).toBe("productId");
    expect(filters.productId).toBe("amp-1");
    expect(
      new URLSearchParams(serializeAnalyticsFilters(filters)).get("campaign"),
    ).toBe("launch");
  });

  it("ignores invalid enum values, malformed dates, and overlong text values", () => {
    const filters = parseAnalyticsFilters(
      `?from=invalid&to=2026-13-40&locale=fr&deviceType=watch&event=arbitrary&groupBy=unsafe&campaign=${"x".repeat(150)}`,
      defaults,
    );

    expect(filters.from).toBe(defaults.from);
    expect(filters.to).toBe(defaults.to);
    expect(filters.locale).toBe("");
    expect(filters.deviceType).toBe("");
    expect(filters.event).toBe("page_view");
    expect(filters.groupBy).toBe("path");
    expect(filters.campaign).toHaveLength(120);
  });
});
