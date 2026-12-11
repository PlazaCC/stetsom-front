import { describe, expect, it } from "vitest";
import type { FieldSpec } from "./section-field-spec";
import { hasInvalidFields, invalidLocales } from "./section-field-validation";

const videoField = {
  kind: "i18n",
  key: "video",
  label: "Vídeo",
  validate: "video-link",
} as Extract<FieldSpec, { kind: "i18n" }>;

describe("localized section validation", () => {
  it("validates only non-empty translations and identifies the affected locale", () => {
    expect(
      invalidLocales(videoField, {
        pt: "https://youtu.be/abcdefghijk",
        en: "not a link",
        es: "",
      }),
    ).toEqual({ en: true });
    expect(
      invalidLocales(videoField, "https://vimeo.com/123456/abc123"),
    ).toEqual({});
    expect(
      invalidLocales({ ...videoField, validate: undefined }, { en: "bad" }),
    ).toEqual({});
  });

  it("finds invalid values in grouped and repeated section fields", () => {
    const fields: FieldSpec[] = [
      {
        kind: "group",
        key: "hero",
        label: "Apresentação",
        fields: [videoField],
      },
      {
        kind: "list",
        key: "items",
        label: "Itens",
        addLabel: "Adicionar",
        itemFields: [videoField],
      },
    ];

    expect(
      hasInvalidFields(fields, {
        hero: { video: { pt: "https://example.com/video" } },
      }),
    ).toBe(true);
    expect(
      hasInvalidFields(fields, { items: [{ video: { en: "bad" } }] }),
    ).toBe(true);
    expect(hasInvalidFields(fields, { hero: {}, items: [] })).toBe(false);
  });

  it("validates optional and required URLs using the shared URL rules", () => {
    const optionalUrl: FieldSpec = {
      kind: "text",
      key: "optional",
      label: "Link opcional",
      inputType: "url",
    };
    const requiredUrl: FieldSpec = {
      ...optionalUrl,
      key: "required",
      required: true,
    };

    expect(hasInvalidFields([optionalUrl], {})).toBe(false);
    expect(
      hasInvalidFields([optionalUrl], { optional: "https://http.com" }),
    ).toBe(false);
    expect(
      hasInvalidFields([optionalUrl], { optional: "http://http.com" }),
    ).toBe(true);
    expect(hasInvalidFields([requiredUrl], {})).toBe(true);
  });

  it("validates localized URL fields and accepts configured internal routes", () => {
    const localizedUrl: FieldSpec = {
      kind: "i18n",
      key: "href",
      label: "Destino",
      inputType: "url",
      allowRelative: true,
    };

    expect(
      invalidLocales(localizedUrl as Extract<FieldSpec, { kind: "i18n" }>, {
        pt: "/sobre",
        en: "https://example.com/en/about",
        es: "http://example.com/es/about",
      }),
    ).toEqual({ es: true });
  });

  it("blocks saving a social post with a malformed permalink", () => {
    const fields: FieldSpec[] = [
      { kind: "social-posts", key: "posts", label: "Publicações" },
    ];

    expect(
      hasInvalidFields(fields, { posts: [{ permalink: "https://http.com" }] }),
    ).toBe(false);
    expect(
      hasInvalidFields(fields, { posts: [{ permalink: "http://http.com" }] }),
    ).toBe(true);
    expect(hasInvalidFields(fields, { posts: [{ permalink: "" }] })).toBe(
      false,
    );
  });
});
