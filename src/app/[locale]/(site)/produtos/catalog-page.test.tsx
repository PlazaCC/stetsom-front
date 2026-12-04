import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  locale: "pt-BR",
  categories: [] as never[],
  resolved: null as unknown,
  products: vi.fn(),
  getCategories: vi.fn(),
  redirect: vi.fn(),
  getPathname: vi.fn(),
}));

vi.mock("@/api/stetsom/server/products-public/products-public", () => ({
  getApiProducts: mocks.products,
}));
vi.mock("next-intl/server", () => ({ getLocale: () => mocks.locale }));
vi.mock("next/navigation", () => ({ permanentRedirect: mocks.redirect }));
vi.mock("@/lib/catalog/public-categories", () => ({
  getPublicCatalogCategories: mocks.getCategories,
}));
vi.mock("@/lib/catalog/taxonomy", () => ({
  localizedTaxonomySlug: (
    slugs: { pt: string; en?: string; es?: string },
    locale: string,
  ) => slugs?.[locale as "pt" | "en" | "es"] ?? slugs?.pt,
  resolveLocalizedTaxonomy: () => mocks.resolved,
}));
vi.mock("@/i18n/navigation", () => ({ getPathname: mocks.getPathname }));
vi.mock("./_components/catalog-content", () => ({
  CatalogContent: () => null,
}));

import { renderCatalogPage } from "./catalog-page";

const category = (patch: Record<string, unknown> = {}) => ({
  id: "cat-1",
  name: "Audio",
  slug: "audio",
  localized_slugs: { pt: "audio", en: "audio" },
  lines: [
    {
      line_id: "line-late",
      name: "Linha Z",
      slug: "z",
      order: 9,
      cover_url: "/z.webp",
    },
    {
      line_id: "line-first",
      name: "Linha A",
      slug: "a",
      order: 1,
      cover_url: "/a.webp",
    },
  ],
  ...patch,
});
const catalog = {
  items: [{ id: "product-1" }],
  total: 1,
  page: 2,
  pageSize: 24,
  totalPages: 1,
};

describe("renderCatalogPage", () => {
  beforeEach(() => {
    mocks.locale = "pt-BR";
    mocks.categories = [category()] as never[];
    mocks.resolved = null;
    mocks.products.mockReset().mockResolvedValue(catalog);
    mocks.getCategories.mockReset().mockResolvedValue(mocks.categories);
    mocks.redirect.mockReset().mockImplementation((href: string) => {
      throw new Error(`redirect:${href}`);
    });
    mocks.getPathname
      .mockReset()
      .mockImplementation(
        ({
          href,
        }: {
          href: { pathname: string; params: Record<string, string> };
        }) =>
          href.pathname
            .replace("[category]", href.params.category)
            .replace("[line]", href.params.line ?? ""),
      );
  });

  it("normalizes search parameters, locale and product filters", async () => {
    mocks.locale = "es";
    const element = await renderCatalogPage({
      searchParams: {
        q: "  amplificador ",
        sort: "newest",
        page: "0",
        discontinued: "1",
        export: "1",
      },
    });
    expect(mocks.getCategories).toHaveBeenCalledWith("es");
    expect(mocks.products).toHaveBeenCalledWith({
      q: "amplificador",
      category: undefined,
      line: undefined,
      sort: "newest",
      include_discontinued: true,
      is_export: true,
      page: 1,
      pageSize: 24,
      locale: "es",
    });
    expect((element?.props as { lineCards: unknown }).lineCards).toBeNull();
  });

  it("renders ordered line cards before product retrieval when a category has no refinements", async () => {
    mocks.resolved = { category: category(), line: null };
    const element = await renderCatalogPage({
      category: "audio",
      searchParams: {},
    });
    expect(mocks.products).not.toHaveBeenCalled();
    const props = element?.props as {
      catalog: { items: unknown[] };
      lineCards: { lines: { line_id: string }[] };
    };
    expect(props.catalog.items).toEqual([]);
    expect(props.lineCards.lines.map((line) => line.line_id)).toEqual([
      "line-first",
      "line-late",
    ]);
  });

  it.each([
    [{ q: "amp", page: "2" }, true, 2],
    [{ q: "amp", discontinued: "0" }, false, 1],
    [{ q: "   " }, false, 1],
    [{ discontinued: "1" }, true, 1],
  ] as const)(
    "uses the explicit or default discontinued filter for %j",
    async (searchParams, includeDiscontinued, page) => {
      mocks.locale = "en";
      await renderCatalogPage({ searchParams });
      expect(mocks.products).toHaveBeenCalledWith(
        expect.objectContaining({
          include_discontinued: includeDiscontinued,
          is_export: undefined,
          locale: "en",
          page,
        }),
      );
    },
  );

  it("returns null for unknown categories or lines and redirects localized aliases with filters", async () => {
    mocks.resolved = null;
    expect(
      await renderCatalogPage({ category: "unknown", searchParams: {} }),
    ).toBeNull();

    mocks.resolved = { category: category(), line: null };
    await expect(
      renderCatalogPage({
        category: "audio",
        line: "unknown",
        searchParams: {},
      }),
    ).rejects.toThrow("redirect:/produtos/audio");

    mocks.locale = "en";
    mocks.resolved = {
      category: category({ localized_slugs: { pt: "audio", en: "sound" } }),
      line: { localized_slugs: { pt: "a", en: "alpha" } },
    };
    await expect(
      renderCatalogPage({
        category: "audio",
        line: "a",
        searchParams: { q: "x y", page: "3" },
      }),
    ).rejects.toThrow("redirect:/produtos/sound/alpha?q=x+y&page=3");
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/produtos/sound/alpha?q=x+y&page=3",
    );
  });

  it("degrades optional category or product failures and propagates category-specific failure", async () => {
    mocks.getCategories.mockRejectedValueOnce(new Error("catalog unavailable"));
    const element = await renderCatalogPage({ searchParams: {} });
    expect(mocks.products).toHaveBeenCalled();
    expect(element).toBeTruthy();

    mocks.getCategories.mockRejectedValueOnce(
      new Error("category unavailable"),
    );
    await expect(
      renderCatalogPage({ category: "audio", searchParams: {} }),
    ).rejects.toThrow("category unavailable");

    mocks.products.mockRejectedValueOnce(new Error("products unavailable"));
    const fallback = await renderCatalogPage({
      all: true,
      searchParams: { page: "4" },
    });
    const props = fallback?.props as {
      catalog: { items: unknown[]; page: number };
      lineCards: unknown;
    };
    expect(props.catalog).toMatchObject({ items: [], page: 4 });
    expect(props.lineCards).toBeNull();
  });
});
