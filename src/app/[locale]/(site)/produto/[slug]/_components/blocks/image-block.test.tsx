import { render, screen } from "@testing-library/react";
import type React from "react";
import type { ProductBlock } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";
import { ImageBlock } from "./image-block";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock("./block-article", () => ({
  BlockArticle: ({
    children,
    root,
    baseClass,
  }: React.PropsWithChildren<{
    root: { id: string };
    baseClass: string;
  }>) => (
    <article id={root.id} data-block={baseClass}>
      {children}
    </article>
  ),
}));
vi.mock("./block-header", () => ({
  BlockHeader: ({
    title,
    description,
  }: {
    title?: string;
    description?: string;
  }) => (
    <header>
      {title && <h2>{title}</h2>}
      {description && <p>{description}</p>}
    </header>
  ),
}));

const block = (data: Record<string, unknown>) =>
  ({ type: "IMAGE", data, block_id: "image-1" }) as ProductBlock;
const rootProps = { id: "image-1", "data-block-scope": "image-1" as const };

describe("ImageBlock", () => {
  it("uses the fallback image and renders a plain full layout without optional content", () => {
    render(
      <ImageBlock
        block={block({ layout: "full" })}
        productName="Amplificador"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );

    expect(screen.getByRole("article")).toHaveAttribute(
      "data-block",
      "blockImage",
    );
    expect(
      screen.getByRole("img", { name: "Amplificador visual" }),
    ).toHaveAttribute("src", "/fallback.webp");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText("blockImage__caption")).not.toBeInTheDocument();
  });

  it("renders side content, caption and a safe external link with author alt text", () => {
    render(
      <ImageBlock
        block={block({
          layout: "side",
          file_url: "/speaker.webp",
          alt: "Alto falante",
          url: "https://example.test/gallery",
          title: "Detalhes",
          description: "Vista lateral",
          caption: "Produto em destaque",
        })}
        productName="Amplificador"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );

    expect(
      screen.getByRole("link", { name: /Alto falanteblockImageNewTab/ }),
    ).toHaveAttribute("href", "https://example.test/gallery");
    expect(screen.getByRole("link")).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(
      screen.getByRole("heading", { name: "Detalhes" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Vista lateral")).toBeInTheDocument();
    expect(screen.getByText("Produto em destaque")).toBeInTheDocument();
  });

  it("keeps internal links in the same tab and allows side images without a heading", () => {
    const { rerender } = render(
      <ImageBlock
        block={block({
          layout: "side",
          file_url: "/speaker.webp",
          url: "/catalogo",
        })}
        productName="Amplificador"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );

    expect(screen.getByRole("link")).toHaveAttribute("href", "/catalogo");
    expect(screen.getByRole("link")).not.toHaveAttribute("target");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();

    rerender(
      <ImageBlock
        block={block({ layout: "full", title: "Vista" })}
        productName="Amplificador"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );
    expect(screen.getByRole("heading", { name: "Vista" })).toBeInTheDocument();
  });
});
