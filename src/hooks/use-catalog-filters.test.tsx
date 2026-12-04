import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { router, search, routeParams, pathname } = vi.hoisted(() => ({
  router: { replace: vi.fn() },
  search: { value: "q=amplifier&page=4&export=1" },
  routeParams: {
    value: { category: "amplificadores", line: "mono" as string | undefined },
  },
  pathname: { value: "/produtos/[category]/[line]" },
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => router,
  usePathname: () => pathname.value,
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search.value),
  useParams: () => routeParams.value,
}));

import { useCatalogFilters } from "./use-catalog-filters";

describe("useCatalogFilters", () => {
  beforeEach(() => {
    router.replace.mockReset();
    search.value = "q=amplifier&page=4&export=1";
    routeParams.value = { category: "amplificadores", line: "mono" };
    pathname.value = "/produtos/[category]/[line]";
  });

  it("reads taxonomy and query state and resets pagination after search changes", () => {
    const { result } = renderHook(() => useCatalogFilters());
    expect(result.current).toMatchObject({
      activeCategory: "amplificadores",
      activeLine: "mono",
      search: "amplifier",
      page: 4,
      showExport: true,
      showDiscontinued: true,
    });

    act(() => result.current.setSearch("subwoofer"));
    expect(router.replace).toHaveBeenCalledWith(
      {
        pathname: "/produtos/[category]/[line]",
        params: { category: "amplificadores", line: "mono" },
        query: { q: "subwoofer", export: "1" },
      },
      { scroll: false },
    );
  });

  it("preserves a space between words across debounced URL updates", () => {
    search.value = "";
    const { result, rerender } = renderHook(() => useCatalogFilters());
    router.replace.mockImplementation(({ query }) => {
      search.value = new URLSearchParams(query).toString();
    });

    act(() => result.current.setSearch("som "));
    rerender();
    expect(result.current.search).toBe("som ");

    act(() => result.current.setSearch(result.current.search + "alto"));
    rerender();
    expect(result.current.search).toBe("som alto");
  });

  it("switches taxonomy routes and preserves search when clearing the modal filters", () => {
    const { result } = renderHook(() => useCatalogFilters());
    act(() => result.current.setShowAll(true));
    expect(router.replace).toHaveBeenCalledWith(
      {
        pathname: "/produtos/[category]/produtos",
        params: { category: "amplificadores" },
        query: { q: "amplifier", export: "1" },
      },
      { scroll: false },
    );

    act(() => result.current.clearFilters());
    expect(router.replace).toHaveBeenLastCalledWith(
      { pathname: "/produtos", query: { q: "amplifier" } },
      { scroll: false },
    );
  });

  it("updates optional filters and resets pagination only for filter changes", () => {
    search.value = "q=amp&page=3&sort=price&discontinued=1&export=1";
    const { result } = renderHook(() => useCatalogFilters());

    act(() => result.current.setSort("relevance"));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/[line]",
        params: { category: "amplificadores", line: "mono" },
        query: { q: "amp", discontinued: "1", export: "1" },
      },
      { scroll: false },
    );

    act(() => result.current.setPage(1));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/[line]",
        params: { category: "amplificadores", line: "mono" },
        query: { q: "amp", sort: "price", discontinued: "1", export: "1" },
      },
      { scroll: false },
    );

    act(() => result.current.setShowDiscontinued(false));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/[line]",
        params: { category: "amplificadores", line: "mono" },
        query: { q: "amp", sort: "price", discontinued: "0", export: "1" },
      },
      { scroll: false },
    );
    act(() => result.current.setShowExport(false));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/[line]",
        params: { category: "amplificadores", line: "mono" },
        query: { q: "amp", sort: "price", discontinued: "1" },
      },
      { scroll: false },
    );
  });

  it("handles root, category, line, and all-products taxonomy transitions", () => {
    routeParams.value = { category: "amplificadores", line: undefined };
    pathname.value = "/produtos/[category]";
    search.value = "page=4&q=amp";
    const { result } = renderHook(() => useCatalogFilters());

    act(() => result.current.setActiveLine("mono"));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/[line]",
        params: { category: "amplificadores", line: "mono" },
        query: { q: "amp" },
      },
      { scroll: false },
    );

    act(() => result.current.setActiveLine("todas"));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]",
        params: { category: "amplificadores" },
        query: { q: "amp" },
      },
      { scroll: false },
    );

    act(() => result.current.setCategoryAll("subwoofers"));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/produtos",
        params: { category: "subwoofers" },
        query: { q: "amp" },
      },
      { scroll: false },
    );

    act(() => result.current.setActiveCategory("todos"));
    expect(router.replace).toHaveBeenLastCalledWith(
      { pathname: "/produtos", query: { q: "amp" } },
      { scroll: false },
    );
  });

  it("keeps the all-products route while paging and removes empty search", () => {
    routeParams.value = { category: "subwoofers", line: undefined };
    pathname.value = "/produtos/[category]/produtos";
    search.value = "q=amp&page=1&discontinued=0";
    const { result } = renderHook(() => useCatalogFilters());
    expect(result.current.showDiscontinued).toBe(false);

    act(() => result.current.setPage(3));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/produtos",
        params: { category: "subwoofers" },
        query: { q: "amp", page: "3", discontinued: "0" },
      },
      { scroll: false },
    );

    act(() => result.current.setSearch(""));
    expect(router.replace).toHaveBeenLastCalledWith(
      {
        pathname: "/produtos/[category]/produtos",
        params: { category: "subwoofers" },
        query: {},
      },
      { scroll: false },
    );
  });
});
