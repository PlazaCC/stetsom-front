import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductEditorLayout } from "./product-editor-layout";

describe("ProductEditorLayout", () => {
  it("shows the editor panel and preview in the selected device layout", () => {
    const { rerender } = render(
      <ProductEditorLayout
        panel={<p>Painel do produto</p>}
        preview={<p>Prévia</p>}
        device="mobile"
      />,
    );
    expect(screen.getByText("Painel do produto")).toBeInTheDocument();
    expect(screen.getByText("Prévia").parentElement).toHaveClass(
      "lg:w-[411px]",
    );

    rerender(
      <ProductEditorLayout
        panel={<p>Painel do produto</p>}
        preview={<p>Prévia</p>}
        device="desktop"
      />,
    );
    expect(screen.getByText("Prévia").parentElement).toHaveClass(
      "min-w-0",
      "flex-1",
    );
  });
});
