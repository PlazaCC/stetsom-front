import { describe, expect, it } from "vitest";
import { slugify } from "./slugify";

describe("slugify", () => {
  it("normalizes accents and whitespace into URL-safe separators", () => {
    expect(slugify("  Amplificador Áudio & Vídeo  ")).toBe(
      "amplificador-audio-video",
    );
  });

  it("returns an empty value when no letters or numbers are present", () => {
    expect(slugify("--- !!! ---")).toBe("");
  });
});
