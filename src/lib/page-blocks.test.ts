import { describe, expect, it } from "vitest";
import type { PageBlock } from "@/api/stetsom/model";
import { getPageBlock, resolveQualityPlayerVideo } from "./page-blocks";

describe("page block helpers", () => {
  it("returns matching section data or an empty object", () => {
    const blocks = [
      {
        block_id: "hero-1",
        type: "TEXT",
        section_id: "hero",
        order: 0,
        available_locales: ["pt"],
        data: { title: "Página" },
      },
    ] as PageBlock[];
    expect(getPageBlock<{ title: string }>(blocks, "hero")).toEqual({
      title: "Página",
    });
    expect(getPageBlock(blocks, "missing")).toEqual({});
  });

  it("selects the locale link, Portuguese fallback, or uploaded video", () => {
    const localized = {
      fullVideoLink: {
        pt: "https://youtu.be/abcdefghijk",
        en: "https://vimeo.com/123456",
      },
    };
    expect(resolveQualityPlayerVideo(localized, "en")).toBe(
      "https://vimeo.com/123456",
    );
    expect(
      resolveQualityPlayerVideo(
        { fullVideoLink: { pt: "https://youtu.be/abcdefghijk" } },
        "es",
      ),
    ).toBe("https://youtu.be/abcdefghijk");
    expect(
      resolveQualityPlayerVideo(
        { fullVideoLink: "https://example.com/video" },
        "pt",
      ),
    ).toBeUndefined();
    expect(
      resolveQualityPlayerVideo({ fullVideo_url: "/video.mp4" }, "pt"),
    ).toBe("/video.mp4");
  });
});
