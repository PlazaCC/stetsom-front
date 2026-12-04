import { render, screen } from "@testing-library/react";
import type React from "react";
import type { ProductBlock } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";
import { BlockRenderer } from "./block-renderer";

vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => (
    <div data-testid="page-container">{children}</div>
  ),
}));
vi.mock("./blocks/block-registry", () => ({
  BLOCK_COMPONENTS: {
    TEXT: ({
      rootProps,
      fullWidth,
    }: {
      rootProps: React.HTMLAttributes<HTMLElement> & {
        "data-editor-target"?: string;
      };
      fullWidth: boolean;
    }) => (
      <article {...rootProps} data-full-width={String(fullWidth)}>
        Block content
      </article>
    ),
  },
}));

const block = (data: Record<string, unknown>, type = "TEXT") =>
  ({ block_id: "block-auto", type, data }) as ProductBlock;

describe("BlockRenderer", () => {
  it("uses the automatic block scope and page container for a default block", () => {
    render(
      <BlockRenderer
        block={block({})}
        productName="Product"
        fallbackImage="/fallback.webp"
      />,
    );

    expect(screen.getByTestId("page-container")).toContainElement(
      screen.getByRole("article"),
    );
    expect(screen.getByRole("article")).toHaveAttribute("id", "block-auto");
    expect(screen.getByRole("article")).toHaveAttribute(
      "data-block-scope",
      "block-auto",
    );
    expect(screen.getByRole("article")).toHaveAttribute(
      "data-full-width",
      "false",
    );
    expect(screen.getByRole("article")).not.toHaveAttribute(
      "data-editor-target",
    );
    expect(document.querySelector("style")).not.toBeInTheDocument();
  });

  it("applies a custom scope and background in editor mode and renders full-width outside the container", () => {
    render(
      <BlockRenderer
        block={block({
          style: {
            fullWidth: true,
            customId: "hero-custom",
            backgroundColor: "#123456",
            backgroundImageUrl: "/hero.webp",
            customCss: ".blockText__title { color: red; }",
          },
        })}
        productName="Product"
        fallbackImage="/fallback.webp"
        editable
      />,
    );

    const article = screen.getByRole("article");
    expect(screen.queryByTestId("page-container")).not.toBeInTheDocument();
    expect(article).toHaveAttribute("id", "hero-custom");
    expect(article).toHaveAttribute("data-editor-target", "block:block-auto");
    expect(article.style.backgroundColor).toBe("rgb(18, 52, 86)");
    expect(article.style.backgroundImage).toBe('url("/hero.webp")');
    expect(document.querySelector("style")).toHaveTextContent(
      '[data-block-scope="hero-custom"] .blockText__title',
    );
  });

  it("skips unregistered block types", () => {
    const { container } = render(
      <BlockRenderer
        block={block({ text: "unsupported" }, "UNSUPPORTED")}
        productName="Product"
        fallbackImage="/fallback.webp"
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
