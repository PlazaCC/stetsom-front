export type PartnerLocationMapStatus =
  | "CONFIRMED"
  | "PENDING_CONFIRMATION"
  | "MISSING";

type PartnerLocationCoordinates = {
  location_verified?: boolean;
  lat?: number | null;
  lng?: number | null;
};

export function getPartnerLocationMapStatus(
  location: PartnerLocationCoordinates,
): PartnerLocationMapStatus {
  if (location.location_verified) return "CONFIRMED";
  if (location.lat != null && location.lng != null) {
    return "PENDING_CONFIRMATION";
  }
  return "MISSING";
}

export function getPartnerLocationBadgeStatus(
  status: PartnerLocationMapStatus,
): "CONFIRMED" | "APPROXIMATE" | "MISSING" {
  if (status === "PENDING_CONFIRMATION") return "APPROXIMATE";
  return status;
}
