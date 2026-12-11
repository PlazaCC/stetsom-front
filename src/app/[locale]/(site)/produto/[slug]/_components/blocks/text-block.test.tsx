import { render, screen } from "@testing-library/react";
import type React from "react";
import type { ProductBlock } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";
import { TextBlock } from "./text-block";

vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content: string }) => <div>{content}</div>,
}));
vi.mock("./block-article", () => ({
  BlockArticle: ({
    children,
    className,
    root,
  }: React.PropsWithChildren<{
    className?: string;
    root: { id: string };
  }>) => (
    <article id={root.id} className={className}>
      {children}
    </article>
  ),
}));

const block = (data: Record<string, unknown>) =>
  ({ type: "TEXT", data, block_id: "text-1" }) as ProductBlock;
const rootProps = { id: "text-1", "data-block-scope": "text-1" as const };

describe("TextBlock", () => {
  it("omits empty blocks and renders a titled localized text block with alignment", () => {
    const { rerender } = render(
      <TextBlock
        block={block({ title: "   ", content: 4 })}
        productName="Product"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );
    expect(screen.queryByRole("article")).not.toBeInTheDocument();

    rerender(
      <TextBlock
        block={block({
          title: "Informações",
          content: "Detalhes",
          align: "right",
        })}
        productName="Product"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
        fullWidth
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Informações" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Detalhes")).toBeInTheDocument();
    expect(screen.getByRole("article")).toHaveClass("text-right", "lg:px-42.5");
  });

  it("uses a safe default alignment and omits an absent title", () => {
    render(
      <TextBlock
        block={block({ content: "<p>Rich content</p>", align: "unexpected" })}
        productName="Product"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("<p>Rich content</p>")).toBeInTheDocument();
    expect(screen.getByRole("article")).toHaveClass("text-left");
  });
});
