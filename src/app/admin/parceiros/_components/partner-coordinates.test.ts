import { describe, expect, it } from "vitest";
import { formatCoordinate, parseCoordinates } from "./partner-coordinates";

describe("partner coordinate input", () => {
  it("parses pasted coordinates with comma and point decimals", () => {
    expect(parseCoordinates("Lat: -8,05; Lng: -34.9000")).toEqual([
      -8.05, -34.9,
    ]);
    expect(parseCoordinates("no coordinates here")).toEqual([]);
  });

  it("formats coordinates without insignificant trailing zeros", () => {
    expect(formatCoordinate(-8.05)).toBe("-8.05");
    expect(formatCoordinate(0)).toBe("0");
    expect(formatCoordinate(12.123456789)).toBe("12.12345679");
  });
});
