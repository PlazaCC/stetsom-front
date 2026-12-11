import { fireEvent, render, screen } from "@testing-library/react";
import type { ProductCatalogResponse } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogProductsList } from "./catalog-products-list";

const { openCompare } = vi.hoisted(() => ({ openCompare: vi.fn() }));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, number>) =>
    values ? key + ":" + values.page + "/" + values.total : key,
}));
vi.mock("./product-compare/compare-provider", () => ({
  useCompareContext: () => ({ openCompare }),
}));
vi.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ className }: { className?: string }) => (
    <span data-skeleton={className} />
  ),
}));
vi.mock("@/components/ui/public-empty-state", () => ({
  PublicEmptyState: ({
    title,
    description,
  }: {
    title: string;
    description: string;
  }) => (
    <div role="status">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  ),
}));
vi.mock("@/components/ui/product-card", () => ({
  ProductCard: ({
    name,
    badge,
    onCompare,
    analyticsCategoryId,
    analyticsPosition,
    analyticsSource,
    analyticsSearchTerm,
    analyticsResultCount,
  }: {
    name: string;
    badge?: string;
    onCompare: () => void;
    analyticsCategoryId?: string;
    analyticsPosition?: number;
    analyticsSource?: string;
    analyticsSearchTerm?: string;
    analyticsResultCount?: number;
  }) => (
    <article
      data-analytics-category={analyticsCategoryId}
      data-analytics-position={analyticsPosition}
      data-analytics-source={analyticsSource}
      data-analytics-search-term={analyticsSearchTerm}
      data-analytics-result-count={analyticsResultCount}
    >
      <p>{name}</p>
      {badge && <span>{badge}</span>}
      <button type="button" onClick={onCompare}>
        Comparar {name}
      </button>
    </article>
  ),
}));

const product = {
  id: "product-1",
  sku: null,
  slug: "amplificador",
  available_locales: ["pt"],
  name: "Amplificador",
  category: "Áudio",
  line: null,
  variants: [],
  thumbnail_url: null,
  highlight_url: null,
  status: "PUBLISHED",
  is_discontinued: true,
  is_export: false,
  highlighted_specs: [],
} as ProductCatalogResponse["items"][number];

beforeEach(() => vi.clearAllMocks());

describe("CatalogProductsList", () => {
  it("distinguishes an empty catalog from an empty search result", () => {
    const props = {
      products: [],
      currentPage: 1,
      totalPages: 1,
      onPageChange: vi.fn(),
    };
    const { rerender } = render(
      <CatalogProductsList {...props} isCatalogEmpty />,
    );
    expect(
      screen.getByRole("heading", { name: "emptyCatalogTitle" }),
    ).toBeInTheDocument();
    expect(screen.getByText("emptyCatalogDescription")).toBeInTheDocument();

    rerender(<CatalogProductsList {...props} />);
    expect(
      screen.getByRole("heading", { name: "emptyResultsTitle" }),
    ).toBeInTheDocument();
    expect(screen.getByText("emptyResultsDescription")).toBeInTheDocument();
  });

  it("shows the requested loading placeholders and disables pagination while loading", () => {
    render(
      <CatalogProductsList
        products={[product]}
        currentPage={2}
        totalPages={3}
        onPageChange={vi.fn()}
        isLoading
        placeholderCount={3}
      />,
    );

    expect(screen.getByRole("status", { name: "loading" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(document.querySelectorAll("[data-skeleton]")).toHaveLength(12);
    expect(
      screen.getByRole("button", { name: "paginationPrevious" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "paginationNext" }),
    ).toBeDisabled();
    expect(screen.queryByText("Amplificador")).not.toBeInTheDocument();
  });

  it("opens comparison for a discontinued product and paginates only within the valid range", () => {
    const onPageChange = vi.fn();
    render(
      <CatalogProductsList
        products={[product]}
        currentPage={1}
        totalPages={2}
        categoryId="category-1"
        positionOffset={20}
        searchTerm="amp"
        resultCount={42}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText("discontinued")).toBeInTheDocument();
    expect(screen.getByText("Amplificador").closest("article")).toHaveAttribute(
      "data-analytics-category",
      "category-1",
    );
    expect(screen.getByText("Amplificador").closest("article")).toHaveAttribute(
      "data-analytics-position",
      "21",
    );
    expect(screen.getByText("Amplificador").closest("article")).toHaveAttribute(
      "data-analytics-source",
      "catalog",
    );
    expect(screen.getByText("Amplificador").closest("article")).toHaveAttribute(
      "data-analytics-search-term",
      "amp",
    );
    expect(screen.getByText("Amplificador").closest("article")).toHaveAttribute(
      "data-analytics-result-count",
      "42",
    );
    expect(
      screen.getByRole("button", { name: "paginationPrevious" }),
    ).toBeDisabled();
    expect(screen.getByText("paginationInfo:1/2")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Comparar Amplificador" }),
    );
    expect(openCompare).toHaveBeenCalledWith({
      id: "product-1",
      slug: "amplificador",
      name: "Amplificador",
      category: "Áudio",
      thumbnail_url: null,
    });
    fireEvent.click(screen.getByRole("button", { name: "paginationNext" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
