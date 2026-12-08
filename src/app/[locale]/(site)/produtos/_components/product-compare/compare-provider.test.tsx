import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ initialSlug: null as string | null }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => ({ get: () => mocks.initialSlug }),
}));

import { CompareProvider, useCompareContext } from "./compare-provider";

function Consumer() {
  const compare = useCompareContext();
  const product = {
    id: "product-speaker",
    slug: "speaker",
    name: "Speaker",
    category: "Audio",
    thumbnail_url: null,
  };
  const otherProduct = {
    ...product,
    id: "product-subwoofer",
    slug: "subwoofer",
    name: "Subwoofer",
  };
  return (
    <section>
      <output>{`${compare.mode}:${compare.slots.join(",")}:${compare.sidebarOpen}`}</output>
      <button onClick={() => compare.openCompare(product)}>
        Abrir comparação
      </button>
      <button onClick={compare.openCompareEmpty}>Abrir comparação vazia</button>
      <button onClick={() => compare.setSlot(0, product)}>
        Selecionar coluna 1
      </button>
      <button onClick={() => compare.setSlot(1, product)}>
        Selecionar coluna 2
      </button>
      <button onClick={() => compare.setSlot(1, otherProduct)}>
        Selecionar produto diferente
      </button>
      <button onClick={() => compare.clearSlot(0)}>Limpar coluna 1</button>
      <button onClick={() => compare.setSidebarOpen(true)}>
        Abrir filtros
      </button>
      <button onClick={compare.closeCompare}>Fechar comparação</button>
    </section>
  );
}

describe("CompareProvider", () => {
  it("seeds comparison from a deep link, prevents duplicate products and resets state", () => {
    mocks.initialSlug = "first-product";
    render(
      <CompareProvider>
        <Consumer />
      </CompareProvider>,
    );
    expect(
      screen.getByText("comparing:first-product,:false"),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar coluna 2" }),
    );
    expect(
      screen.getByText("comparing:first-product,speaker:false"),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar coluna 2" }),
    );
    expect(
      screen.getByText("comparing:first-product,speaker:false"),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar coluna 1" }),
    );
    expect(screen.getByText("comparing:speaker,:false")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpar coluna 1" }));
    expect(screen.getByText("comparing:,:false")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Abrir filtros" }));
    expect(screen.getByText("comparing:,:true")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar comparação" }));
    expect(screen.getByText("idle:,:true")).toBeInTheDocument();
  });

  it("opens a fresh comparison from idle mode and enforces the provider boundary", () => {
    mocks.initialSlug = null;
    const { unmount } = render(
      <CompareProvider>
        <Consumer />
      </CompareProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Abrir comparação" }));
    expect(screen.getByText("comparing:speaker,:false")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar produto diferente" }),
    );
    expect(
      screen.getByText("comparing:speaker,subwoofer:false"),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Abrir comparação vazia" }),
    );
    expect(screen.getByText("comparing:,:false")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar comparação" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Abrir comparação vazia" }),
    );
    expect(screen.getByText("comparing:,:false")).toBeInTheDocument();
    unmount();
    expect(() => render(<Consumer />)).toThrow(
      "useCompareContext must be used within a CompareProvider",
    );
  });
});
