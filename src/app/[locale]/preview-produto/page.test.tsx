import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock(
  "@/app/[locale]/(site)/produto/[slug]/_components/product-detail-view",
  () => ({
    ProductDetailView: () => (
      <div>
        <button data-editor-target="title">Editar título</button>
        <button data-editor-target="block:block-1">Editar bloco</button>
        <button data-editor-target="invalid">Alvo inválido</button>
        <button data-overlay-control="true">Controle do overlay</button>
      </div>
    ),
  }),
);
vi.mock("./_components/preview-editor-overlay", () => ({
  PreviewEditorOverlay: () => <aside>Ferramentas do preview</aside>,
}));

import PreviewProdutoPage from "./page";

describe("PreviewProdutoPage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("announces readiness, receives a model and emits intents for editable regions", async () => {
    const postMessage = vi
      .spyOn(window.parent, "postMessage")
      .mockImplementation(() => undefined);
    render(<PreviewProdutoPage />);
    expect(screen.getByText("Carregando preview…")).toBeInTheDocument();
    expect(postMessage).toHaveBeenCalledWith(
      { type: "stetsom-preview-ready" },
      window.location.origin,
    );

    window.dispatchEvent(
      new MessageEvent("message", {
        origin: "https://untrusted.test",
        data: { type: "stetsom-preview-model", model: { name: "Ignored" } },
      }),
    );
    expect(screen.getByText("Carregando preview…")).toBeInTheDocument();
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: window.location.origin,
        data: {
          type: "stetsom-preview-model",
          model: { name: "Amplificador" },
        },
      }),
    );
    expect(
      await screen.findByText("Ferramentas do preview"),
    ).toBeInTheDocument();

    const title = screen.getByRole("button", { name: "Editar título" });
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    const preventDefault = vi.spyOn(click, "preventDefault");
    const stopPropagation = vi.spyOn(click, "stopPropagation");
    fireEvent(title, click);
    expect(postMessage).toHaveBeenLastCalledWith(
      {
        type: "stetsom-preview-intent",
        target: { kind: "general", field: "title" },
      },
      window.location.origin,
    );
    expect(preventDefault).toHaveBeenCalled();
    expect(stopPropagation).toHaveBeenCalled();
  });

  it("highlights and scrolls matching selections, collapses on Escape and ignores non-edit clicks", async () => {
    const postMessage = vi
      .spyOn(window.parent, "postMessage")
      .mockImplementation(() => undefined);
    render(<PreviewProdutoPage />);
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: window.location.origin,
        data: {
          type: "stetsom-preview-model",
          model: { name: "Amplificador" },
        },
      }),
    );
    const title = await screen.findByRole("button", { name: "Editar título" });
    const originalRects = HTMLElement.prototype.getClientRects;
    const rects = vi
      .spyOn(HTMLElement.prototype, "getClientRects")
      .mockImplementation(function (this: HTMLElement) {
        return this === title
          ? ([{ width: 10, height: 10 } as DOMRect] as unknown as DOMRectList)
          : originalRects.call(this);
      });
    const scroll = vi.fn();
    Object.defineProperty(title, "scrollIntoView", {
      configurable: true,
      value: scroll,
    });
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: window.location.origin,
        data: {
          type: "stetsom-preview-selection",
          selection: { kind: "general", field: "title" },
        },
      }),
    );
    await waitFor(() =>
      expect(title).toHaveAttribute("data-editor-active", "true"),
    );
    expect(scroll).toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: "stetsom-preview-intent", target: { kind: "general" } },
      window.location.origin,
    );
    fireEvent.click(screen.getByRole("button", { name: "Alvo inválido" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Controle do overlay" }),
    );
    expect(postMessage).toHaveBeenCalledTimes(2);
    rects.mockRestore();
  });
});
