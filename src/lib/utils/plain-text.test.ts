import { describe, expect, it } from "vitest";
import { decodeHtmlEntities, stripHtmlTags } from "./plain-text";

describe("plain text helpers", () => {
  it("strips markup without joining words around inline elements", () => {
    expect(stripHtmlTags("Alta <strong>potência</strong> agora")).toBe(
      "Alta  potência  agora",
    );
  });

  it("preserves literal or incomplete less-than sequences", () => {
    expect(stripHtmlTags("Entrada < 1 V rms")).toBe("Entrada < 1 V rms");
    expect(stripHtmlTags("Texto <strong sem fechamento")).toBe(
      "Texto <strong sem fechamento",
    );
  });

  it("decodes one pass of named and numeric entities", () => {
    expect(decodeHtmlEntities("A &amp; B &#x1F680; &amp;lt;")).toBe(
      "A & B 🚀 &lt;",
    );
  });
});
