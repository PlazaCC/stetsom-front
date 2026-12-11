import { describe, expect, it } from "vitest";
import { isAllowedVideoLink, resolveVideoSource } from "./video-embed";

describe("video source resolution", () => {
  it("recognizes YouTube formats and preserves a start time", () => {
    expect(
      resolveVideoSource("https://www.youtube.com/watch?v=abcdefghijk&t=42"),
    ).toEqual({
      kind: "embed",
      provider: "youtube",
      src: "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&rel=0&playsinline=1&start=42",
    });
    expect(resolveVideoSource("https://youtu.be/abcdefghijk")?.kind).toBe(
      "embed",
    );
    expect(resolveVideoSource("https://youtube.com/watch?v=bad")).toBeNull();
  });

  it("recognizes Vimeo privacy hashes and leaves file URLs as files", () => {
    expect(resolveVideoSource("https://vimeo.com/123456/abc123")).toEqual({
      kind: "embed",
      provider: "vimeo",
      src: "https://player.vimeo.com/video/123456?autoplay=1&h=abc123",
    });
    expect(resolveVideoSource("/uploads/video.mp4")).toEqual({
      kind: "file",
      src: "/uploads/video.mp4",
    });
    expect(resolveVideoSource("https://cdn.example.com/video.mp4")).toEqual({
      kind: "file",
      src: "https://cdn.example.com/video.mp4",
    });
    expect(resolveVideoSource("")).toBeNull();
    expect(isAllowedVideoLink("https://example.com/video.mp4")).toBe(false);
  });
});
