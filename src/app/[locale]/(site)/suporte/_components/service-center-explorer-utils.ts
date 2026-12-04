import type { LatLng } from "@/lib/geocode";
import type { MappablePartnerLocation } from "./service-center-map-data";

export type GeoStatus =
  | "idle"
  | "loading"
  | "denied"
  | "unavailable"
  | "timeout"
  | "unsupported";

export type SearchError =
  | "locationSearchTooLong"
  | "locationSearchInvalid"
  | "locationSearchLimited"
  | "locationSearchUnavailable";

export function geoStatusFromErrorCode(code: number): GeoStatus {
  if (code === 1) return "denied";
  if (code === 3) return "timeout";
  return "unavailable";
}

export function geocodeErrorFromStatus(status: number): SearchError {
  if (status === 429) return "locationSearchLimited";
  if (status === 400 || status === 422) return "locationSearchInvalid";
  return "locationSearchUnavailable";
}

function distanceKm(from: LatLng, to: LatLng): number {
  const lat = ((to.lat - from.lat) * Math.PI) / 180;
  const lng = ((to.lng - from.lng) * Math.PI) / 180;
  const a =
    Math.sin(lat / 2) ** 2 +
    Math.cos((from.lat * Math.PI) / 180) *
      Math.cos((to.lat * Math.PI) / 180) *
      Math.sin(lng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/** Sort nearby service centers first and pin an explicitly selected result. */
export function orderServiceCenters(
  locations: MappablePartnerLocation[],
  center: LatLng | null,
  selectedId: string | null,
): MappablePartnerLocation[] {
  const ordered = [...locations];
  if (center) {
    ordered.sort((a, b) => distanceKm(center, a) - distanceKm(center, b));
  }
  if (selectedId) {
    const index = ordered.findIndex((location) => location.id === selectedId);
    if (index > 0) {
      const [selected] = ordered.splice(index, 1);
      if (selected) ordered.unshift(selected);
    }
  }
  return ordered;
}
