import { describe, expect, it } from "vitest";
import {
  formatSpecKey,
  getYouTubeEmbedUrl,
  isExternalLink,
  resolveTextAlignClass,
  scopeBlockCss,
  toBlockHeading,
  toBlockStyle,
  toGalleryBlockData,
  toImageBlockData,
  toModel3dBlockData,
  toSafeLinkUrl,
  toTextBlockData,
} from "./product";

describe("product block data", () => {
  it("keeps only string text fields", () => {
    expect(
      toTextBlockData({ title: "Título", content: 3, align: "right" }),
    ).toEqual({
      title: "Título",
      content: undefined,
      align: "right",
    });
    expect(toBlockHeading({ title: "", description: "Descrição" })).toEqual({
      title: undefined,
      description: "Descrição",
    });
    expect(toTextBlockData({ title: "   ", content: "\n  " })).toEqual({
      title: undefined,
      content: undefined,
      align: undefined,
    });
    expect(toBlockHeading({ title: "  ", description: "\t" })).toEqual({
      title: undefined,
      description: undefined,
    });
  });

  it("normalizes allowed links and rejects unsafe or malformed schemes", () => {
    expect(toSafeLinkUrl(" /produtos/amplificador ")).toBe(
      "/produtos/amplificador",
    );
    expect(toSafeLinkUrl("stetsom.com.br/produtos")).toBe(
      "https://stetsom.com.br/produtos",
    );
    expect(toSafeLinkUrl("//stetsom.com.br")).toBe("https://stetsom.com.br/");
    expect(toSafeLinkUrl("javascript:alert(1)")).toBeUndefined();
    expect(toSafeLinkUrl("https://bad host")).toBeUndefined();
    expect(toSafeLinkUrl(null)).toBeUndefined();
  });

  it("sanitizes image, gallery, model, and style block values", () => {
    expect(
      toImageBlockData({
        file_url: " /media/a.png ",
        caption: 1,
        layout: "unexpected",
        alt: " Texto alternativo ",
        url: "javascript:alert(1)",
      }),
    ).toEqual({
      file_url: "/media/a.png",
      caption: undefined,
      layout: "full",
      alt: "Texto alternativo",
      url: undefined,
    });
    expect(
      toGalleryBlockData({
        images: ["/a.png", { file_url: "/b.png" }, { file_url: 2 }, null],
      }),
    ).toEqual({ images: ["/a.png", "/b.png"] });
    expect(
      toModel3dBlockData({ file_url: "model.glb", backgroundColor: "#fff" }),
    ).toEqual({
      url: "model.glb",
      backgroundColor: "#fff",
      backgroundImage: undefined,
    });
    expect(
      toBlockStyle({
        style: { fullWidth: true, customId: "hero", customCss: 4 },
      }),
    ).toEqual({
      fullWidth: true,
      backgroundColor: undefined,
      backgroundImageUrl: undefined,
      customId: "hero",
      customCss: undefined,
    });
  });

  it("recognizes YouTube links and basic presentation helpers", () => {
    expect(getYouTubeEmbedUrl("https://youtu.be/abcdefghijk")).toBe(
      "https://www.youtube.com/embed/abcdefghijk",
    );
    expect(getYouTubeEmbedUrl("https://example.com/video")).toBeNull();
    expect(isExternalLink("https://stetsom.com.br")).toBe(true);
    expect(isExternalLink("/produtos")).toBe(false);
    expect(resolveTextAlignClass("center")).toBe("text-center");
    expect(resolveTextAlignClass("unknown")).toBe("text-left");
    expect(formatSpecKey("potencia_rms")).toBe("potencia rms");
  });
});

describe("scopeBlockCss", () => {
  it("scopes selectors and nested media queries", () => {
    expect(scopeBlockCss(".title, p { color: red; }", "hero-1")).toContain(
      '[data-block-scope="hero-1"] .title, [data-block-scope="hero-1"] p',
    );
    expect(
      scopeBlockCss(
        "@media (min-width: 600px) { .title { color: red; } }",
        "hero",
      ),
    ).toContain('[data-block-scope="hero"] .title');
  });

  it("removes CSS imports and executable CSS values while retaining safe declarations", () => {
    const css = scopeBlockCss(
      '@import url("https://evil.test/x.css"); .title { color: red; background: url("javascript:alert(1)"); width: expression(alert(1)); }',
      "hero",
    );
    expect(css).toContain("color: red");
    expect(css).not.toContain("@import");
    expect(css).not.toContain("javascript:");
    expect(css).not.toContain("expression(");
  });

  it("handles empty input and escaped scope identifiers", () => {
    expect(scopeBlockCss(undefined, "hero")).toBe("");
    expect(scopeBlockCss(".title { color: red; }", 'hero"one')).toContain(
      '[data-block-scope="hero\\"one"]',
    );
  });
});
