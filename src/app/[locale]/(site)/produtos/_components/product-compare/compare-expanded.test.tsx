import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  slots: ["alpha", null] as [string | null, string | null],
  close: vi.fn(),
  setSlot: vi.fn(),
  clearSlot: vi.fn(),
  recordSiteEvent: vi.fn(),
  results: {} as Record<string, { data?: unknown; isError?: boolean }>,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: [string, string | null] }) =>
    mocks.results[queryKey[1] ?? ""] ?? { isError: false },
}));
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) =>
    ({
      compare: "Compare",
      compareClose: "Close comparison",
      compareLoadError: "Unable to load product",
      compareReplace: "Replace product",
      compareVariant: "Variant",
      compareOtherSpecs: "Other specifications",
    })[key] ?? key,
}));
vi.mock("@/api/stetsom/endpoints/products-public/products-public", () => ({
  getApiProductsSlug: vi.fn(),
}));
vi.mock("@/lib/analytics", () => ({
  recordSiteEvent: mocks.recordSiteEvent,
}));
vi.mock("./compare-provider", () => ({
  useCompareContext: () => ({
    slots: mocks.slots,
    closeCompare: mocks.close,
    setSlot: mocks.setSlot,
    clearSlot: mocks.clearSlot,
  }),
}));
vi.mock("./compare-column", () => ({
  CompareColumn: ({
    product,
    onReplace,
  }: {
    product: { name: string };
    onReplace: () => void;
  }) => (
    <article>
      {product.name}
      <button onClick={onReplace}>Trocar {product.name}</button>
    </article>
  ),
}));
vi.mock("./compare-column-selector", () => ({
  CompareColumnSelector: ({
    categoryName,
    awaitingCategory,
    excludeSlugs,
    onSelect,
  }: {
    categoryName: string | null;
    awaitingCategory: boolean;
    excludeSlugs: string[];
    onSelect: (product: { id: string; slug: string }) => void;
  }) => (
    <section>
      <p data-awaiting-category={awaitingCategory}>
        {categoryName ??
          (awaitingCategory ? "Carregando categoria" : "Todas as categorias")}
      </p>
      <p>Ignorar {excludeSlugs.join(",")}</p>
      <button onClick={() => onSelect({ id: "beta-id", slug: "beta" })}>
        Selecionar produto beta
      </button>
    </section>
  ),
}));
vi.mock("@/components/ui/skeleton", () => ({
  Skeleton: () => <div data-testid="skeleton" />,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
  }) => <button {...props}>{children}</button>,
}));
vi.mock("@/components/ui/spec-value", () => ({
  SpecValue: ({ entries }: { entries: { title: string }[] }) => (
    <span>{entries.map((entry) => entry.title).join(",") || "—"}</span>
  ),
}));
vi.mock("next/image", () => ({
  default: ({ src }: { src: string }) => (
    <span data-testid="product-image" data-src={src} />
  ),
}));
vi.mock("@/components/ui/dialog", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/dialog")>();
  return {
    ...actual,
    DialogTitle: ({ children, ...props }: React.PropsWithChildren) => (
      <h2 {...props}>{children}</h2>
    ),
  };
});

import { CompareExpanded } from "./compare-expanded";

const product = (
  name: string,
  category: { name: string; slug: string } | undefined = {
    name: "Áudio",
    slug: "audio",
  },
) => ({
  category,
  product: {
    id: name,
    name,
    description: "Detalhes",
    images: [
      {
        image_id: `${name}-image`,
        library_id: "image",
        image_url: `/images/${name}.webp`,
        order: 0,
        is_highlight: false,
        created_at: "2026-01-01",
      },
    ],
    variants: [
      {
        variant_id: `${name}-large`,
        name: "Grande",
        order: 1,
        attributes: [
          {
            attribute_id: "power",
            attribute_name: "Potência",
            group_id: "audio",
            group_name: "Áudio",
            value: "100 W",
            order: 0,
            highlighted: false,
          },
        ],
      },
      {
        variant_id: `${name}-small`,
        name: "Compacto",
        order: 0,
        attributes: [
          {
            attribute_id: "voltage",
            attribute_name: "Tensão",
            group_id: null,
            value: "12 V",
            order: 0,
            highlighted: false,
          },
        ],
      },
    ],
  },
});

describe("CompareExpanded", () => {
  beforeEach(() => {
    mocks.slots = ["alpha", null];
    for (const fn of [mocks.close, mocks.setSlot, mocks.clearSlot])
      fn.mockReset();
    mocks.recordSiteEvent.mockReset();
    mocks.results = { alpha: { data: product("Amplificador") } };
  });

  it("keeps the title fixed while the comparison body is the scroll region", () => {
    mocks.slots = [null, null];
    mocks.results = {};
    const { container } = render(<CompareExpanded />);

    const header = container.querySelector('[data-slot="dialog-header"]');
    const body = container.querySelector('[data-slot="dialog-body"]');

    expect(header).toHaveClass("shrink-0");
    expect(body).toHaveClass("overflow-y-auto");
    expect(header?.parentElement).toBe(body?.parentElement);
    expect(body?.parentElement).not.toHaveClass("overflow-y-auto");
    expect(screen.getAllByText("Todas as categorias")).toHaveLength(4);
  });

  it("loads one product, anchors the empty slot to its category and handles selection and closing", () => {
    render(<CompareExpanded />);
    expect(screen.getAllByText("Amplificador")).toHaveLength(2);
    expect(screen.getAllByText("Áudio").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ignorar alpha")).toHaveLength(2);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Selecionar produto beta" })[0]!,
    );
    expect(mocks.setSlot).toHaveBeenCalledWith(1, {
      id: "beta-id",
      slug: "beta",
    });
    fireEvent.click(screen.getByRole("button", { name: "Close comparison" }));
    expect(mocks.close).toHaveBeenCalled();
  });

  it("records a stable product set after both product records load", () => {
    mocks.slots = ["alpha", "beta"];
    mocks.results = {
      alpha: { data: product("z-last") },
      beta: { data: product("a-first") },
    };

    render(<CompareExpanded />);

    expect(mocks.recordSiteEvent).toHaveBeenCalledWith("compare", {
      context: "compare",
      productSet: "a-first,z-last",
      comparisonSize: 2,
    });
  });

  it("shows skeleton and error replacement states for unloaded selected slots", () => {
    mocks.slots = ["alpha", "broken"];
    mocks.results = { alpha: { isError: false }, broken: { isError: true } };
    const { rerender } = render(<CompareExpanded />);
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Replace product" })[0]!,
    );
    expect(mocks.clearSlot).toHaveBeenCalledWith(1);

    mocks.results = { alpha: { isError: true }, broken: { isError: true } };
    rerender(<CompareExpanded />);
    expect(screen.getAllByText("Unable to load product")).toHaveLength(4);
  });

  it("renders the unified mobile comparison table and allows variant switching", () => {
    mocks.slots = ["alpha", "beta"];
    mocks.results = {
      alpha: { data: product("Amplificador") },
      beta: { data: product("Subwoofer", undefined) },
    };
    render(<CompareExpanded />);
    expect(screen.getByText("Potência")).toBeInTheDocument();
    expect(screen.getByText("Tensão")).toBeInTheDocument();
    const selectors = screen.getAllByRole("combobox");
    fireEvent.change(selectors[0]!, {
      target: { value: "Amplificador-large" },
    });
    expect(screen.getAllByText("Grande").length).toBeGreaterThan(0);
    expect(screen.getByText("100 W")).toBeInTheDocument();
    expect(screen.getByText("12 V")).toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Replace product" })[0]!,
    );
    expect(mocks.clearSlot).toHaveBeenCalledWith(0);
  });

  it("waits for the selected product category before filtering the empty slot", () => {
    mocks.results = {
      alpha: { data: product("Amplificador", { name: "Áudio", slug: "" }) },
    };

    render(<CompareExpanded />);

    expect(
      document.querySelectorAll('[data-awaiting-category="true"]'),
    ).toHaveLength(2);
    expect(screen.getAllByText("Ignorar alpha")).toHaveLength(2);
  });

  it("renders mobile headers without optional images or specification rows", () => {
    mocks.slots = ["alpha", "beta"];
    const withoutSpecs = (name: string) => ({
      category: undefined,
      product: {
        name,
        images: [],
        variants: [],
      },
    });
    mocks.results = {
      alpha: { data: withoutSpecs("Amplificador") },
      beta: { data: withoutSpecs("Subwoofer") },
    };

    render(<CompareExpanded />);

    expect(screen.getAllByText("Amplificador").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Subwoofer").length).toBeGreaterThan(0);
    expect(screen.queryByText("compareVariant")).not.toBeInTheDocument();
    expect(screen.queryAllByTestId("product-image")).toHaveLength(0);
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
  });
});
