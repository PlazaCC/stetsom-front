import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProductCardItem } from "@/api/stetsom/model";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  pathname: "/",
  catalogSearch: "",
  setCatalogSearch: vi.fn(),
  suggestionsQuery: "",
  suggestions: [] as {
    id: string;
    slug: string;
    name: string;
    sku?: string | null;
    category: string;
    thumbnail_url?: string | null;
    is_discontinued: boolean;
  }[],
  remaining: 0,
  isLoading: false,
  isActive: false,
}));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => mocks.pathname,
}));
vi.mock("@/hooks/use-catalog-filters", () => ({
  useCatalogFilters: () => ({
    search: mocks.catalogSearch,
    setSearch: mocks.setCatalogSearch,
  }),
}));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    ({
      searchPlaceholderShort: "Buscar",
      searchPlaceholder: "Buscar produtos",
      searching: "Buscando…",
      noResults: "Nenhum resultado",
      viewMore: `Ver mais ${values?.count}`,
      discontinued: "Descontinuado",
    })[key] ?? key,
}));
vi.mock("./use-search-suggestions", () => ({
  useSearchSuggestions: (query: string) => {
    mocks.suggestionsQuery = query;
    return mocks;
  },
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));

import { HeaderSearch } from "./header-search";

const product = (overrides: Partial<ProductCardItem> = {}) =>
  ({
    id: "p-1",
    slug: "amp-1000",
    name: "Amplificador",
    sku: "AMP-1000",
    category: "Áudio",
    thumbnail_url: "/amp.webp",
    is_discontinued: false,
    ...overrides,
  }) as ProductCardItem;

describe("HeaderSearch", () => {
  afterEach(() => vi.useRealTimers());

  beforeEach(() => {
    mocks.push.mockReset();
    mocks.pathname = "/";
    mocks.catalogSearch = "";
    mocks.setCatalogSearch.mockReset();
    mocks.suggestionsQuery = "";
    mocks.suggestions = [];
    mocks.remaining = 0;
    mocks.isLoading = false;
    mocks.isActive = false;
  });

  it("submits trimmed queries, opens and closes suggestions, and closes on outside clicks", () => {
    const onNavigate = vi.fn();
    mocks.isActive = true;
    mocks.suggestions = [product() as never];
    render(
      <>
        <HeaderSearch variant="desktop" onNavigate={onNavigate} />
        <button>Outside</button>
      </>,
    );
    const input = screen.getByPlaceholderText("Buscar");
    fireEvent.focus(input);
    expect(
      screen.getByRole("button", { name: /Amplificador/ }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Amplificador/ }));
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: "/produto/[slug]",
      params: { slug: "amp-1000" },
    });
    expect(onNavigate).toHaveBeenCalledOnce();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "  amplificador  " } });
    fireEvent.submit(input.closest("form")!);
    expect(mocks.push).toHaveBeenLastCalledWith({
      pathname: "/produtos",
      query: { q: "amplificador" },
    });
    expect(onNavigate).toHaveBeenCalledTimes(2);
    fireEvent.focus(input);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));
    expect(
      screen.queryByRole("button", { name: /Amplificador/ }),
    ).not.toBeInTheDocument();
  });

  it("shows loading, empty, and view-more states and renders a fallback thumbnail", () => {
    mocks.isActive = true;
    mocks.isLoading = true;
    const { rerender } = render(<HeaderSearch variant="mobile" />);
    fireEvent.focus(screen.getByPlaceholderText("Buscar produtos"));
    expect(screen.getByText("Buscando…")).toBeInTheDocument();
    mocks.isLoading = false;
    rerender(<HeaderSearch variant="mobile" />);
    fireEvent.focus(screen.getByPlaceholderText("Buscar produtos"));
    expect(screen.getByText("Nenhum resultado")).toBeInTheDocument();
    mocks.suggestions = [
      product({ thumbnail_url: null, is_discontinued: true }) as never,
    ];
    mocks.remaining = 5;
    rerender(<HeaderSearch variant="mobile" />);
    const input = screen.getByPlaceholderText("Buscar produtos");
    fireEvent.change(input, { target: { value: "vulcan" } });
    fireEvent.focus(input);
    expect(screen.getByText("Descontinuado")).toBeInTheDocument();
    expect(screen.getByText("AMP-1000")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver mais 5" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver mais 5" }));
    expect(mocks.push).toHaveBeenCalledWith({
      pathname: "/produtos",
      query: { q: "vulcan" },
    });

    mocks.pathname = "/produtos/[category]";
    mocks.catalogSearch = "vulcan";
    rerender(<HeaderSearch variant="mobile" />);
    expect(screen.getByPlaceholderText("Buscar produtos")).toHaveValue(
      "vulcan",
    );
    fireEvent.focus(screen.getByPlaceholderText("Buscar produtos"));
    expect(mocks.suggestionsQuery).toBe("");
    expect(
      screen.queryByRole("button", { name: /Amplificador/ }),
    ).not.toBeInTheDocument();
  });

  it("updates catalog results from the shared header search without suggestions", () => {
    mocks.pathname = "/produtos/[category]";
    mocks.catalogSearch = "vulcan";
    mocks.isActive = true;
    mocks.suggestions = [product() as never];
    vi.useFakeTimers();

    render(<HeaderSearch variant="desktop" />);
    const input = screen.getByPlaceholderText("Buscar");
    expect(input).toHaveValue("vulcan");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "strobo" } });
    expect(mocks.suggestionsQuery).toBe("");
    expect(
      screen.queryByRole("button", { name: /Amplificador/ }),
    ).not.toBeInTheDocument();
    expect(mocks.setCatalogSearch).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(400));
    expect(mocks.setCatalogSearch).toHaveBeenCalledWith("strobo");

    fireEvent.change(input, { target: { value: "  vulcan  " } });
    fireEvent.submit(input.closest("form")!);
    expect(mocks.setCatalogSearch).toHaveBeenLastCalledWith("vulcan");
  });
});
