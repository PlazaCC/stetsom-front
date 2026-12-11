import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ProductCardItem } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getProducts: vi.fn(),
  query: {
    data: { items: [] as ProductCardItem[] },
    isPending: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  },
  queryOptions: undefined as
    | {
        queryKey: unknown[];
        queryFn: (context: { signal: AbortSignal }) => unknown;
        enabled: boolean;
      }
    | undefined,
}));

vi.mock("@/api/stetsom/endpoints/products-public/products-public", () => ({
  getApiProducts: mocks.getProducts,
}));
vi.mock("@tanstack/react-query", () => ({
  keepPreviousData: "keep-previous-data",
  useQuery: (options: typeof mocks.queryOptions) => {
    mocks.queryOptions = options;
    return mocks.query;
  },
}));
vi.mock("next-intl", () => ({
  useLocale: () => "pt-BR",
  useTranslations: () => (key: string, values?: { category: string }) =>
    values ? `${key}:${values.category}` : key,
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));

import { CompareColumnSelector } from "./compare-column-selector";

beforeEach(() => {
  vi.useRealTimers();
  mocks.getProducts.mockReset();
  mocks.queryOptions = undefined;
  mocks.query = {
    data: { items: [] },
    isPending: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  };
});

describe("CompareColumnSelector", () => {
  it("waits for the anchor category before querying products", () => {
    mocks.query.isPending = true;
    render(
      <CompareColumnSelector
        categorySlug={null}
        categoryName={null}
        awaitingCategory
        excludeSlugs={[]}
        onSelect={vi.fn()}
      />,
    );

    expect(mocks.queryOptions?.enabled).toBe(false);
    expect(
      screen.getByRole("searchbox", { name: "compareSelectorPlaceholder" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("compareSelectorEmpty")).not.toBeInTheDocument();
  });

  it("debounces search, excludes products already in the comparison, and returns the selected preview", async () => {
    const onSelect = vi.fn();
    mocks.getProducts.mockResolvedValue({ items: [] });
    const candidate = {
      id: "candidate-id",
      slug: "candidate",
      name: "Candidato",
      category: "Áudio",
      thumbnail_url: "/candidate.webp",
    } as ProductCardItem;
    const existing = {
      ...candidate,
      id: "existing-id",
      slug: "already-added",
      name: "Já adicionado",
    } as ProductCardItem;
    mocks.query.data = { items: [existing, candidate] };
    vi.useFakeTimers();
    render(
      <CompareColumnSelector
        categorySlug="audio"
        categoryName="Áudio"
        awaitingCategory={false}
        excludeSlugs={["already-added"]}
        onSelect={onSelect}
      />,
    );

    const search = screen.getByRole("searchbox", {
      name: "compareSelectorPlaceholder",
    });
    fireEvent.change(search, { target: { value: "stetsom" } });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    expect(
      screen.queryByRole("button", { name: /Já adicionado/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Candidato/ }),
    ).toBeInTheDocument();
    expect(mocks.queryOptions?.queryKey).toEqual([
      "compare-selector",
      "audio",
      "stetsom",
      "pt",
    ]);
    const queryResult = await mocks.queryOptions?.queryFn({
      signal: new AbortController().signal,
    });
    expect(mocks.getProducts).toHaveBeenCalledWith(
      {
        locale: "pt",
        category: "audio",
        q: "stetsom",
        page: 1,
        pageSize: 24,
        sort: "relevance",
        include_discontinued: false,
      },
      expect.any(AbortSignal),
    );
    expect(queryResult).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Candidato/ }));
    expect(onSelect).toHaveBeenCalledWith({
      id: "candidate-id",
      slug: "candidate",
      name: "Candidato",
      category: "Áudio",
      thumbnail_url: "/candidate.webp",
    });
    vi.useRealTimers();
  });

  it("offers retry when the product search fails", () => {
    mocks.query.isError = true;
    render(
      <CompareColumnSelector
        categorySlug="audio"
        categoryName="Áudio"
        awaitingCategory={false}
        excludeSlugs={[]}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "compareRetry" }));
    expect(mocks.query.refetch).toHaveBeenCalledOnce();
  });
});
