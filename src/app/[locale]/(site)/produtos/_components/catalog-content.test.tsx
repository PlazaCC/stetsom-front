import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  state: {
    activeCategory: "amps",
    activeLine: "todas",
    search: "",
    sort: "relevance",
    page: 1,
    showDiscontinued: false,
    showExport: false,
    showAll: false,
  },
  setActiveCategory: vi.fn(),
  setActiveLine: vi.fn(),
  setShowAll: vi.fn(),
  setSearch: vi.fn(),
  setSort: vi.fn(),
  setPage: vi.fn(),
  setShowDiscontinued: vi.fn(),
  setShowExport: vi.fn(),
  clearFilters: vi.fn(),
  setSidebarOpen: vi.fn(),
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/hooks/use-catalog-filters", () => ({
  useCatalogFilters: () => ({
    ...mocks.state,
    setActiveCategory: mocks.setActiveCategory,
    setActiveLine: mocks.setActiveLine,
    setShowAll: mocks.setShowAll,
    setSearch: mocks.setSearch,
    setSort: mocks.setSort,
    setPage: mocks.setPage,
    setShowDiscontinued: mocks.setShowDiscontinued,
    setShowExport: mocks.setShowExport,
    clearFilters: mocks.clearFilters,
  }),
}));
vi.mock("./product-compare/compare-provider", () => ({
  useCompareContext: () => ({
    sidebarOpen: false,
    setSidebarOpen: mocks.setSidebarOpen,
  }),
}));
vi.mock("./catalog-hero", () => ({
  CatalogHero: ({
    totalProducts,
    totalLines,
  }: {
    totalProducts: number;
    totalLines?: number;
  }) => (
    <header>
      {totalProducts} produtos · {totalLines ?? "todos"} linhas
    </header>
  ),
}));
vi.mock("./catalog-category-bar", () => ({
  CatalogCategoryBar: ({
    categories,
    disabled,
    onCategoryChange,
  }: {
    categories: { name: string; slug: string }[];
    disabled: boolean;
    onCategoryChange: (slug: string) => void;
  }) => (
    <nav>
      {categories.map((category) => (
        <button
          key={category.slug}
          disabled={disabled}
          onClick={() => onCategoryChange(category.slug)}
        >
          {category.name}
        </button>
      ))}
    </nav>
  ),
}));
vi.mock("./catalog-desktop-actions", () => ({
  CatalogDesktopActions: ({
    onToggleFilters,
    onShowAll,
    onBackToLines,
    hasCategory,
    showAll,
  }: {
    onToggleFilters: () => void;
    onShowAll: () => void;
    onBackToLines: () => void;
    hasCategory: boolean;
    showAll: boolean;
  }) => (
    <div>
      <button onClick={onToggleFilters}>Filtros desktop</button>
      {hasCategory && !showAll && (
        <button onClick={onShowAll}>Todos os produtos</button>
      )}
      {showAll && <button onClick={onBackToLines}>Voltar às linhas</button>}
    </div>
  ),
}));
vi.mock("./catalog-mobile-actions", () => ({
  CatalogMobileActions: ({
    onToggleFilters,
  }: {
    onToggleFilters: () => void;
  }) => <button onClick={onToggleFilters}>Filtros mobile</button>,
}));
vi.mock("./catalog-mobile-filter-sheet", () => ({
  CatalogMobileFilterSheet: ({
    open,
    search,
    onSearchChange,
  }: {
    open: boolean;
    search: string;
    onSearchChange: (value: string) => void;
  }) => (
    <div data-testid="mobile-sheet" data-open={open}>
      <input
        aria-label="Busca mobile"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />
    </div>
  ),
}));
vi.mock("./catalog-sidebar", () => ({
  CatalogSidebar: ({
    open,
    search,
    onSearchChange,
  }: {
    open: boolean;
    search: string;
    onSearchChange: (value: string) => void;
  }) => (
    <aside data-testid="desktop-sidebar" data-open={open}>
      <input
        aria-label="Busca desktop"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />
    </aside>
  ),
}));
vi.mock("./catalog-lines-grid", () => ({
  CatalogLinesGrid: ({
    lines,
    onSelectLine,
  }: {
    lines: { slug: string; name: string }[];
    onSelectLine: (slug: string) => void;
  }) => (
    <div>
      {lines.map((line) => (
        <button key={line.slug} onClick={() => onSelectLine(line.slug)}>
          {line.name}
        </button>
      ))}
    </div>
  ),
}));
vi.mock("./catalog-products-list", () => ({
  CatalogProductsList: ({
    products,
    currentPage,
    totalPages,
    isCatalogEmpty,
    onPageChange,
  }: {
    products: unknown[];
    currentPage: number;
    totalPages: number;
    isCatalogEmpty: boolean;
    onPageChange: (page: number) => void;
  }) => (
    <section data-testid="products" data-empty={isCatalogEmpty}>
      {products.length} produtos / página {currentPage} de {totalPages}
      <button onClick={() => onPageChange(currentPage + 1)}>Próxima</button>
    </section>
  ),
}));
vi.mock("./product-compare/compare-modal", () => ({
  CompareModal: () => <div>Compare modal</div>,
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));

import { CatalogContent } from "./catalog-content";

const categories = [
  {
    id: "category-1",
    name: "Amplificadores",
    slug: "amps",
    icon_url: null,
    lines: [
      { line_id: "line-2", name: "Linha B", slug: "b", order: 2 },
      { line_id: "line-1", name: "Linha A", slug: "a", order: 1 },
    ],
  },
] as never;
const catalog = {
  items: [{ id: "product-1" }],
  total: 1,
  totalPages: 3,
} as never;

describe("CatalogContent", () => {
  beforeEach(() => {
    Object.assign(mocks.state, {
      activeCategory: "amps",
      activeLine: "todas",
      search: "",
      sort: "relevance",
      page: 1,
      showDiscontinued: false,
      showExport: false,
      showAll: false,
    });
    for (const fn of [
      mocks.setActiveCategory,
      mocks.setActiveLine,
      mocks.setShowAll,
      mocks.setSearch,
      mocks.setSort,
      mocks.setPage,
      mocks.setShowDiscontinued,
      mocks.setShowExport,
      mocks.clearFilters,
      mocks.setSidebarOpen,
    ])
      fn.mockReset();
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("min-width"),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  });
  afterEach(() => vi.useRealTimers());

  it("shows ordered category lines and can transition to products and pagination", () => {
    const props = {
      categories,
      catalog,
      lineCards: {
        lines: [
          { line_id: "line-a", slug: "a", name: "Linha A", cover_url: null },
          { line_id: "line-b", slug: "b", name: "Linha B", cover_url: null },
        ],
      },
    };
    const view = render(<CatalogContent {...props} />);
    expect(screen.getByText("1 produtos · 2 linhas")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Linha A" }));
    expect(mocks.setActiveLine).toHaveBeenCalledWith("a");
    fireEvent.click(screen.getByRole("button", { name: "Todos os produtos" }));
    expect(mocks.setShowAll).toHaveBeenCalledWith(true);
    mocks.state.showAll = true;
    view.rerender(<CatalogContent {...props} />);
    expect(screen.getByTestId("products")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    expect(mocks.setPage).toHaveBeenCalledWith(2);
    expect(screen.getByTestId("desktop-sidebar")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filtros desktop" }));
    expect(mocks.setSidebarOpen).toHaveBeenCalledWith(true);
    expect(screen.getByText("Compare modal")).toBeInTheDocument();
  });

  it("renders mobile filters and debounces search changes", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    vi.useFakeTimers();
    mocks.state.activeLine = "a";
    render(
      <CatalogContent
        categories={categories}
        catalog={catalog}
        lineCards={{
          lines: [
            { line_id: "line-a", slug: "a", name: "Linha A", cover_url: null },
          ],
        }}
      />,
    );
    expect(screen.getByTestId("mobile-sheet")).toBeInTheDocument();
    expect(screen.getByTestId("products")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Busca mobile" }), {
      target: { value: "subwoofer" },
    });
    expect(mocks.setSearch).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(mocks.setSearch).toHaveBeenCalledWith("subwoofer");
    fireEvent.click(screen.getByRole("button", { name: "Amplificadores" }));
    expect(mocks.setActiveCategory).toHaveBeenCalledWith("amps");
    vi.useRealTimers();
  });
});
