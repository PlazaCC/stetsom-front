import { describe, expect, it } from "vitest";
import {
  isRichTextContent,
  plainTextToBlockHtml,
  toBlockTextHtml,
} from "./block-text";

describe("block text conversion", () => {
  it("converts blank-line separated text to safe paragraphs", () => {
    expect(plainTextToBlockHtml("  ")).toBe("");
    expect(
      plainTextToBlockHtml("Linha <um>\ncontinua\n\n Outro parágrafo "),
    ).toBe("<p>Linha &lt;um&gt;<br>continua</p><p> Outro parágrafo </p>");
    expect(plainTextToBlockHtml("Primeira\r\nSegunda")).toBe(
      "<p>Primeira<br>Segunda</p>",
    );
  });

  it("distinguishes existing rich text from legacy plain text", () => {
    expect(isRichTextContent("  <p>Conteúdo</p>")).toBe(true);
    expect(isRichTextContent(" Conteúdo antigo ")).toBe(false);
    expect(toBlockTextHtml("Texto antigo")).toBe("<p>Texto antigo</p>");
    expect(toBlockTextHtml("<p>Já formatado</p>")).toBe("<p>Já formatado</p>");
  });
});
