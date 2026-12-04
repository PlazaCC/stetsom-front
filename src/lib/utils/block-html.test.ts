import { describe, expect, it } from "vitest";
import { sanitizeBlockHtml } from "./block-html";

describe("sanitizeBlockHtml", () => {
  it("keeps safe HTML and removes executable markup", () => {
    expect(
      sanitizeBlockHtml("<p>Conteúdo</p><script>alert(1)</script>", "article"),
    ).toEqual({
      html: "<p>Conteúdo</p>",
      css: "",
      removedContent: true,
    });
  });

  it("extracts and scopes style rules separately from the HTML", () => {
    const result = sanitizeBlockHtml(
      '<style>.title { color: red; }</style><h2 class="title">Título</h2>',
      "article-2",
    );
    expect(result.html).toBe('<h2 class="title">Título</h2>');
    expect(result.css).toContain('[data-block-scope="article-2"] .title');
    expect(result.removedContent).toBe(false);
  });
});
