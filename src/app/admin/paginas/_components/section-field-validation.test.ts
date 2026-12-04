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
});
