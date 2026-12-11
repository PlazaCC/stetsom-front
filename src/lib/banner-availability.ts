import type { Banner } from "@/api/stetsom/model";

export type EffectiveBannerStatus = "ACTIVE" | "SCHEDULED" | "INACTIVE";

/** Resolves the public visibility state for a banner at a given instant. */
export function getEffectiveBannerStatus(
  banner: Pick<Banner, "status" | "scheduled_at">,
  now = new Date(),
): EffectiveBannerStatus {
  if (banner.status !== "SCHEDULED") return banner.status;

  const scheduledAt = banner.scheduled_at
    ? new Date(banner.scheduled_at)
    : null;
  if (!scheduledAt || Number.isNaN(scheduledAt.getTime())) return "SCHEDULED";
  return scheduledAt > now ? "SCHEDULED" : "ACTIVE";
}
