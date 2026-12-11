import React, { useRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EditorTarget } from "@/app/admin/_components/product-wizard/editor-target";

const observers: Array<{
  disconnect: ReturnType<typeof vi.fn>;
  callback: ResizeObserverCallback;
}> = [];

import { PreviewEditorOverlay } from "./preview-editor-overlay";

function Preview({
  selection,
  emitIntent,
  withBlock = false,
}: {
  selection: EditorTarget | null;
  emitIntent: (target: EditorTarget) => void;
  withBlock?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  return (
    <div id="preview-root" ref={rootRef}>
      <h1 data-editor-target="title">Produto</h1>
      {withBlock && <div data-editor-target="block:block-1">Conteúdo</div>}
      <section id="specifications" data-editor-target="specs">
        Especificações
      </section>
      <PreviewEditorOverlay
        rootRef={rootRef}
        recomputeKey={withBlock}
        selection={selection}
        emitIntent={emitIntent}
      />
    </div>
  );
}

describe("PreviewEditorOverlay", () => {
  beforeEach(() => {
    observers.length = 0;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        callback: ResizeObserverCallback;
        disconnect = vi.fn();
        observe = vi.fn();
        constructor(callback: ResizeObserverCallback) {
          this.callback = callback;
          observers.push(this);
        }
      },
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (this.id === "preview-root") return new DOMRect(50, 100, 500, 900);
        if (this.id === "specifications") return new DOMRect(50, 600, 500, 100);
        if (this.dataset.editorTarget?.startsWith("block:"))
          return new DOMRect(80, 250, 300, 180);
        return new DOMRect(0, 0, 0, 0);
      },
    );
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(
      function (this: HTMLElement) {
        return this.hasAttribute("data-editor-target")
          ? ([new DOMRect(1, 1, 1, 1)] as unknown as DOMRectList)
          : ([] as unknown as DOMRectList);
      },
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("offers the first insertion point before specifications and cleans up resize observation", () => {
    const emitIntent = vi.fn();
    const { unmount } = render(
      <Preview selection={null} emitIntent={emitIntent} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar primeiro bloco" }),
    );
    expect(emitIntent).toHaveBeenCalledWith({ kind: "addBlock", index: 0 });
    unmount();
    expect(observers[0]?.disconnect).toHaveBeenCalledOnce();
  });

  it("labels selected regions and supports editing and inserting after blocks", () => {
    const emitIntent = vi.fn();
    const { container } = render(
      <Preview
        selection={{ kind: "general", field: "title" }}
        emitIntent={emitIntent}
        withBlock
      />,
    );
    expect(container).toHaveTextContent("Título");
    const block = container.querySelector(
      '[data-editor-target="block:block-1"]',
    );
    fireEvent.mouseOver(block as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Editar Bloco" }));
    expect(emitIntent).toHaveBeenCalledWith({
      kind: "block",
      blockId: "block-1",
    });
    const slots = screen.getAllByRole("button", {
      name: "Adicionar bloco aqui",
    });
    expect(slots).toHaveLength(2);
    fireEvent.click(slots[1] as HTMLButtonElement);
    expect(emitIntent).toHaveBeenLastCalledWith({ kind: "addBlock", index: 1 });
    fireEvent.mouseLeave(
      container.querySelector("#preview-root") as HTMLElement,
    );
    expect(
      screen.queryByRole("button", { name: /Editar/ }),
    ).not.toBeInTheDocument();
  });
});
