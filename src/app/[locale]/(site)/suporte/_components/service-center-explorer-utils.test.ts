import { describe, expect, it } from "vitest";
import type { GeocodeSuggestion } from "@/lib/geocode";
import {
  analyticsSearchRegion,
  countServiceCentersInRegion,
  geocodeErrorFromStatus,
  geoStatusFromErrorCode,
  orderServiceCenters,
} from "./service-center-explorer-utils";
import type { MappablePartnerLocation } from "./service-center-map-data";

const point = (id: string, lat: number, lng: number) =>
  ({
    id,
    lat,
    lng,
  }) as MappablePartnerLocation;

describe("service center explorer utilities", () => {
  it("counts service centers by normalized city and keeps region labels coordinate-free", () => {
    const locations: MappablePartnerLocation[] = [
      {
        id: "recife-center",
        name: "Recife",
        lat: -8,
        lng: -34,
        city: "Recife",
        state: "PE",
        country_code: "BR",
      } as MappablePartnerLocation,
      {
        id: "fortaleza-center",
        name: "Fortaleza",
        lat: -3,
        lng: -38,
        city: "Fortaleza",
        state: "CE",
        country_code: "BR",
      } as MappablePartnerLocation,
    ];
    const recife = {
      city: "RECÍFE",
      state: "pe",
      country_code: "BR",
    } as GeocodeSuggestion;

    expect(countServiceCentersInRegion(locations, recife)).toBe(1);
    expect(
      countServiceCentersInRegion(locations, {
        city: "Manaus",
        state: "AM",
        country_code: "BR",
      } as GeocodeSuggestion),
    ).toBe(0);
    expect(analyticsSearchRegion(recife)).toBe("RECÍFE, pe, BR");
  });

  it("maps geolocation and search errors to specific user-facing states", () => {
    expect(geoStatusFromErrorCode(1)).toBe("denied");
    expect(geoStatusFromErrorCode(3)).toBe("timeout");
    expect(geoStatusFromErrorCode(2)).toBe("unavailable");
    expect(geocodeErrorFromStatus(429)).toBe("locationSearchLimited");
    expect(geocodeErrorFromStatus(422)).toBe("locationSearchInvalid");
    expect(geocodeErrorFromStatus(503)).toBe("locationSearchUnavailable");
  });

  it("orders by distance without mutating the source and keeps a selected center first", () => {
    const source = [
      point("far", -22.9, -43.2),
      point("near", -8.05, -34.9),
      point("middle", -15.8, -47.9),
    ];
    const center = { lat: -8.1, lng: -34.9 };

    expect(
      orderServiceCenters(source, center, null).map(({ id }) => id),
    ).toEqual(["near", "middle", "far"]);
    expect(
      orderServiceCenters(source, center, "far").map(({ id }) => id),
    ).toEqual(["far", "near", "middle"]);
    expect(source.map(({ id }) => id)).toEqual(["far", "near", "middle"]);
    expect(orderServiceCenters(source, null, "missing")).toEqual(source);
  });
});
