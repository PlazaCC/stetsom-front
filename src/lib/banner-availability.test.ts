import { describe, expect, it } from "vitest";
import { getEffectiveBannerStatus } from "./banner-availability";

const now = new Date("2026-12-07T12:00:00.000Z");

describe("getEffectiveBannerStatus", () => {
  it("keeps ACTIVE banners visible regardless of their configured dates", () => {
    expect(
      getEffectiveBannerStatus(
        {
          status: "ACTIVE",
          display_from: "2027-01-01T00:00:00.000Z",
          display_until: "2026-01-01T00:00:00.000Z",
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
          display_from: "2026-12-07T12:00:00.001Z",
          display_until: undefined,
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
          display_from: "2026-12-07T12:00:00.000Z",
          display_until: "2026-12-07T12:00:00.001Z",
        },
        now,
      ),
    ).toBe("ACTIVE");
  });

  it("ends visibility at the exclusive end boundary", () => {
    expect(
      getEffectiveBannerStatus(
        {
          status: "SCHEDULED",
          display_from: undefined,
          display_until: "2026-12-07T12:00:00.000Z",
        },
        now,
      ),
    ).toBe("INACTIVE");
  });

  it("keeps empty, invalid, and reversed schedules repairable in the CMS", () => {
    for (const schedule of [
      { display_from: undefined, display_until: undefined },
      { display_from: "invalid", display_until: undefined },
      {
        display_from: "2026-12-08T00:00:00.000Z",
        display_until: "2026-12-07T00:00:00.000Z",
      },
    ]) {
      expect(
        getEffectiveBannerStatus({ status: "SCHEDULED", ...schedule }, now),
      ).toBe("SCHEDULED");
    }
  });
});
