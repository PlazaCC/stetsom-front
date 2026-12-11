import { describe, expect, it } from "vitest";
import { getEffectiveBannerStatus } from "./banner-availability";

const now = new Date("2026-12-07T12:00:00.000Z");

describe("getEffectiveBannerStatus", () => {
  it("keeps ACTIVE banners visible regardless of a configured schedule", () => {
    expect(
      getEffectiveBannerStatus(
        {
          status: "ACTIVE",
          scheduled_at: "2027-01-01T00:00:00.000Z",
        },
        now,
      ),
    ).toBe("ACTIVE");
  });

  it("keeps a scheduled banner hidden before its inclusive start", () => {
    expect(
      getEffectiveBannerStatus(
        {
          status: "SCHEDULED",
          scheduled_at: "2026-12-07T12:00:00.001Z",
        },
        now,
      ),
    ).toBe("SCHEDULED");
  });

  it("makes a scheduled banner visible at its start and through the open window", () => {
    expect(
      getEffectiveBannerStatus(
        {
          status: "SCHEDULED",
          scheduled_at: "2026-12-07T12:00:00.000Z",
        },
        now,
      ),
    ).toBe("ACTIVE");
  });

  it("keeps empty and invalid schedules repairable in the CMS", () => {
    for (const schedule of [
      { scheduled_at: undefined },
      { scheduled_at: "invalid" },
    ]) {
      expect(
        getEffectiveBannerStatus({ status: "SCHEDULED", ...schedule }, now),
      ).toBe("SCHEDULED");
    }
  });
});
