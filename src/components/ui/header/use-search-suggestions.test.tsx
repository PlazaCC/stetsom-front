import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  locale: "en",
  data: undefined as { items: { id: string }[]; total: number } | undefined,
  isFetching: false,
  params: [] as unknown[],
}));
vi.mock("next-intl", () => ({ useLocale: () => state.locale }));
vi.mock("@/api/stetsom/endpoints/products-public/products-public", () => ({
  useGetApiProducts: (params: unknown) => {
    state.params.push(params);
    return { data: state.data, isFetching: state.isFetching };
  },
}));

import { useSearchSuggestions } from "./use-search-suggestions";

describe("useSearchSuggestions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    state.locale = "en";
    state.data = undefined;
    state.isFetching = false;
    state.params = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("waits for a trimmed query and only activates API search after two characters", () => {
    const { result, rerender } = renderHook(
      ({ query }: { query: string }) => useSearchSuggestions(query),
      { initialProps: { query: "" } },
    );
    expect(result.current).toMatchObject({
      isActive: false,
      isLoading: false,
      remaining: 0,
      suggestions: [],
    });
    rerender({ query: "  amp  " });
    expect(result.current.isActive).toBe(false);
    act(() => vi.advanceTimersByTime(299));
    expect(result.current.isActive).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.isActive).toBe(true);
    expect(state.params.at(-1)).toEqual({
      q: "amp",
      pageSize: 4,
      locale: "en",
      include_discontinued: true,
    });
  });

  it("limits suggestions, reports remaining results, and reflects request loading", () => {
    state.data = {
      items: Array.from({ length: 5 }, (_, index) => ({
        id: `product-${index}`,
      })),
      total: 8,
    };
    state.isFetching = true;
    const { result } = renderHook(() => useSearchSuggestions("speaker"));
    act(() => vi.advanceTimersByTime(300));
    expect(result.current).toMatchObject({
      isActive: true,
      isLoading: true,
      total: 8,
      remaining: 5,
    });
    expect(result.current.suggestions).toHaveLength(3);
  });
});
