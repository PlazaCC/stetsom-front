import { describe, expect, it } from "vitest";
import type { GetApiPartnerLocations200Item } from "@/api/stetsom/model";
import {
  getLocationsBounds,
  getMappableLocations,
  toFeatureCollection,
} from "./service-center-map-data";

const location = (overrides: Record<string, unknown> = {}) =>
  ({
    id: "center-1",
    name: "Recife <Central>",
    type: "SERVICE_CENTER",
    address: "Rua A",
    city: "Recife",
    state: "PE",
    zip: "50000-000",
    country_code: "BR",
    lat: -8.05,
    lng: -34.9,
    location_precision: "CONFIRMED",
    is_active: true,
    ...overrides,
  }) as GetApiPartnerLocations200Item;

describe("service center map data", () => {
  it("filters invalid coordinates and emits GeoJSON in longitude-latitude order", () => {
    const points = getMappableLocations([
      location(),
      location({ id: "invalid", lat: 95, lng: 10 }),
      location({ id: "missing", lat: null, lng: null }),
    ]);

    expect(points.map(({ id }) => id)).toEqual(["center-1"]);
    expect(toFeatureCollection(points)).toMatchObject({
      type: "FeatureCollection",
      features: [
        {
          id: "center-1",
          properties: {
            name: "Recife <Central>",
            location_precision: "CONFIRMED",
          },
          geometry: { type: "Point", coordinates: [-34.9, -8.05] },
        },
      ],
    });
  });

  it("computes bounds for multiple points and returns null for an empty map", () => {
    const points = getMappableLocations([
      location(),
      location({ id: "center-2", lat: -22.9, lng: -43.2 }),
    ]);

    expect(getLocationsBounds(points)).toEqual({
      north: -8.05,
      south: -22.9,
      east: -34.9,
      west: -43.2,
    });
    expect(getLocationsBounds([])).toBeNull();
  });
});
