import { describe, expect, it } from "vitest";
import {
  sanitizeAnalyticsPath,
  sanitizeAnalyticsProperties,
} from "./analytics-sanitization";

describe("browser analytics sanitization", () => {
  it("redacts email and long number values before they reach providers", () => {
    expect(
      sanitizeAnalyticsProperties({
        term: "Contato ana.silva@example.com 5511999999999",
      }),
    ).toEqual({ term: "Contato [email] [number]" });
  });

  it("removes path query data and redacts identifiers in the pathname", () => {
    expect(
      sanitizeAnalyticsPath(
        "/produto/123456789012?email=ana@example.com#details",
      ),
    ).toBe("/produto/[number]");
    expect(
      sanitizeAnalyticsPath("https://external.example/path"),
    ).toBeUndefined();
  });
});
