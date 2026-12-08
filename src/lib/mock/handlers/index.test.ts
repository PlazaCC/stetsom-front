import { beforeEach, describe, expect, it, vi } from "vitest";

const { loadMockData } = vi.hoisted(() => ({ loadMockData: vi.fn() }));

vi.mock("../loader", () => ({ loadMockData }));

import { handleMockRequest } from "./index";

describe("shared social feed mock pages", () => {
  beforeEach(() => loadMockData.mockReset());

  it.each(["home", "about"])(
    "uses the public config feed for the %s placement",
    (slug) => {
      const feed = { handle: "@SHARED", posts: [{ id: "one" }] };
      const page = {
        slug,
        blocks: [
          { section_id: "history", data: { title: "History" } },
          { section_id: "social", data: {} },
        ],
      };
      loadMockData.mockImplementation((segments: string[] | string) => {
        const key = Array.isArray(segments) ? segments.join("--") : segments;
        return key === `pages--${slug}` ? page : { social_feed: feed };
      });

      const result = handleMockRequest(
        ["pages", slug],
        new URLSearchParams(),
      ) as {
        blocks: { section_id: string; data: unknown }[];
      };

      expect(result.blocks[0]?.data).toEqual({ title: "History" });
      expect(result.blocks[1]?.data).toEqual(feed);
    },
  );
});
