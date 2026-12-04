import { describe, expect, it } from "vitest";
import {
  getPartnerLocationBadgeStatus,
  getPartnerLocationMapStatus,
} from "./partner-location-status";

describe("partner location map status", () => {
  it("prioritizes a manually confirmed location", () => {
    expect(
      getPartnerLocationMapStatus({
        location_verified: true,
        lat: -23.5,
        lng: -46.6,
      }),
    ).toBe("CONFIRMED");
  });

  it.each([
    [{ lat: -23.5, lng: -46.6 }, "PENDING_CONFIRMATION"],
    [{ lat: -23.5, lng: null }, "MISSING"],
    [{ lat: null, lng: -46.6 }, "MISSING"],
    [{}, "MISSING"],
  ] as const)("classifies coordinates %o", (location, expected) => {
    expect(getPartnerLocationMapStatus(location)).toBe(expected);
  });

  it.each([
    ["CONFIRMED", "CONFIRMED"],
    ["PENDING_CONFIRMATION", "APPROXIMATE"],
    ["MISSING", "MISSING"],
  ] as const)("maps %s to the table badge", (status, expected) => {
    expect(getPartnerLocationBadgeStatus(status)).toBe(expected);
  });
});
