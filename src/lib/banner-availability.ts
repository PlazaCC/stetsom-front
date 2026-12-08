import type { Banner } from "@/api/stetsom/model";

export type EffectiveBannerStatus = "ACTIVE" | "SCHEDULED" | "INACTIVE";

/** Resolves the public visibility state for a banner at a given instant. */
export function getEffectiveBannerStatus(
  banner: Pick<Banner, "status" | "display_from" | "display_until">,
  now = new Date(),
): EffectiveBannerStatus {
  if (banner.status !== "SCHEDULED") return banner.status;

  const start = banner.display_from ? new Date(banner.display_from) : null;
  const end = banner.display_until ? new Date(banner.display_until) : null;
  if (
    (start && Number.isNaN(start.getTime())) ||
    (end && Number.isNaN(end.getTime())) ||
    (!start && !end) ||
    (start && end && end <= start)
  ) {
    return "SCHEDULED";
  }
  if (start && start > now) return "SCHEDULED";
  if (end && end <= now) return "INACTIVE";
  return "ACTIVE";
}
