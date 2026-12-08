"use client";

import type {
  ProductCatalogResponse,
  PublicCategory,
} from "@/api/stetsom/model";
import { Container } from "@/components/ui/container";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { recordSiteEvent } from "@/lib/analytics";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { CatalogHero } from "./catalog-hero";
import {
  CatalogLinesGrid,
  type CatalogLineCardData,
} from "./catalog-lines-grid";
import { CatalogCategoryBar } from "./catalog-category-bar";
import { CatalogActions } from "./catalog-actions";
import { CatalogMobileFilterSheet } from "./catalog-mobile-filter-sheet";
import { CatalogProductsList } from "./catalog-products-list";
import { CatalogSidebar } from "./catalog-sidebar";
import { useCompareContext } from "./product-compare/compare-provider";
import { CompareModal } from "./product-compare/compare-modal";

interface CategoryOption {
  name: string;
  slug: string;
  iconUrl?: string | null;
}

function toCategoryOptions(
  categories: CategoryOption[],
  allLabel: string,
): CategoryOption[] {
  return [{ name: allLabel, slug: "todos", iconUrl: null }, ...categories];
}

interface CatalogContentProps {
  categories: PublicCategory[];
  catalog: ProductCatalogResponse;
  analyticsContentId?: string;
  /**
   * Line cards for the intermediate category step (a category chosen, no line
   * selected). When present the page renders the category's lines as cards
   * instead of a product grid; `null`/absent on the Novidades and line views.
   */
  lineCards?: {
    lines: CatalogLineCardData[];
  } | null;
}

function CatalogContentInner({
  categories,
  catalog,
  analyticsContentId,
  lineCards = null,
}: CatalogContentProps) {
  const t = useTranslations("Catalog");

  const {
    activeCategory,
    activeLine,
    search,
    sort,
    page,
    showDiscontinued,
    showExport,
    showAll,
    setActiveCategory,
    setActiveLine,
    setShowAll,
    setSort,
    setPage,
    setShowDiscontinued,
    setShowExport,
    clearFilters,
  } = useCatalogFilters();

  const [isDesktop, setIsDesktop] = useState(false);

  // The desktop drawer and the mobile bottom sheet are both portaled `Sheet`s
  // bound to the same `sidebarOpen` state. Rendering both at once would open
  // two overlapping drawers, and CSS breakpoint classes can't toggle portaled
  // content — so the active drawer must be selected in JS. `min-width: 1024px`
  // mirrors Tailwind's `lg` breakpoint used by the action bars below.
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  const categoryItems: CategoryOption[] = useMemo(
    () =>
      categories.map((c) => ({
        name: c.name,
        slug: c.slug,
        iconUrl: c.icon_url,
      })),
    [categories],
  );

  const categoryOptions = useMemo(
    () => toCategoryOptions(categoryItems, t("allCategories")),
    [categoryItems, t],
  );

  const typeFilterOptions = useMemo(
    () => categoryOptions.filter((c) => c.slug !== "todos"),
    [categoryOptions],
  );

  const activeCategorySlug =
    activeCategory === "todos" ? undefined : activeCategory;

  // Product lines from the active category (or all categories), as {name, slug}
  // so the sidebar can drive the `line` filter (slug) while showing the label.
  const productLines = useMemo<CategoryOption[]>(() => {
    const activeRaw = activeCategorySlug
      ? categories.find((c) => c.slug === activeCategorySlug)
      : null;
    const source = activeRaw ? [activeRaw] : categories;
    return source.flatMap((c) =>
      [...c.lines]
        .sort((a, b) => a.order - b.order)
        .map((l) => ({ name: l.name, slug: l.slug })),
    );
  }, [categories, activeCategorySlug]);

  const { sidebarOpen, setSidebarOpen, openCompareEmpty } = useCompareContext();
  const productCards = catalog?.items ?? [];
  const lastEmptyCombination = useRef<string | null>(null);
  const measuredSearch = useRef<string | null>(null);

  useEffect(() => {
    const normalizedSearch = search.trim();
    if (!normalizedSearch) {
      measuredSearch.current = null;
      return;
    }
    if (
      measuredSearch.current === normalizedSearch ||
      !Number.isFinite(catalog.total)
    )
      return;
    const timer = setTimeout(() => {
      measuredSearch.current = normalizedSearch;
      recordSiteEvent("search", { resultCount: catalog.total });
    }, 500);
    return () => clearTimeout(timer);
  }, [catalog.total, search]);
  const hasSearch = Boolean(search.trim());
  const activeFilterCount = [
    activeCategory !== "todos",
    activeLine !== "todas",
    showDiscontinued !== hasSearch,
    showExport,
  ].filter(Boolean).length;
  const isCatalogEmpty =
    catalog?.total === 0 && !hasSearch && !activeFilterCount;
  // Etapa intermediária da taxonomia: categoria escolhida sem linha selecionada
  // mostra as linhas da categoria em cards (em vez do grid de produtos). Com
  // busca ou filtros ligados, vai direto aos produtos — mesma regra da página.
  const hasLines = categories.some(
    ({ slug, lines }) => slug === activeCategorySlug && lines.length > 0,
  );
  const isLineCardsView =
    Boolean(lineCards?.lines.length) &&
    activeCategory !== "todos" &&
    activeLine === "todas" &&
    !showAll &&
    !search &&
    !showDiscontinued &&
    !showExport;

  const activeCategoryRecord = categories.find(
    (category) => category.slug === activeCategory,
  );
  const activeLineRecord = activeCategoryRecord?.lines.find(
    (line) => line.slug === activeLine,
  );

  useEffect(() => {
    if (catalog.total > 0 || (!search.trim() && activeFilterCount === 0)) {
      lastEmptyCombination.current = null;
      return;
    }
    if (isLineCardsView) return;

    const combination = JSON.stringify([
      activeCategory,
      activeLine,
      search.trim(),
      sort,
      showDiscontinued,
      showExport,
    ]);
    if (lastEmptyCombination.current === combination) return;
    lastEmptyCombination.current = combination;

    recordSiteEvent("catalog_filter", {
      filter: "results",
      filterAction: "apply",
      context: "catalog",
      resultCount: 0,
      outcome: "no_results",
      ...(activeCategoryRecord ? { categoryId: activeCategoryRecord.id } : {}),
      ...(activeLineRecord ? { lineId: activeLineRecord.line_id } : {}),
    });
  }, [
    activeCategory,
    activeCategoryRecord,
    activeFilterCount,
    activeLine,
    activeLineRecord,
    catalog.total,
    isLineCardsView,
    search,
    showDiscontinued,
    showExport,
    sort,
  ]);

  const changeSidebarOpen = (open: boolean) => {
    setSidebarOpen(open);
    if (!open) {
      requestAnimationFrame(() => {
        document
          .querySelector<HTMLButtonElement>("[data-catalog-filter-trigger]")
          ?.focus();
      });
    }
  };

  return (
    <div
      data-analytics-content-id={analyticsContentId}
      data-analytics-category-id={activeCategoryRecord?.id}
      data-analytics-line-id={activeLineRecord?.line_id}
    >
      <CatalogHero
        totalProducts={catalog.total}
        totalLines={isLineCardsView ? lineCards?.lines.length : undefined}
      />

      <CatalogCategoryBar
        categories={categoryOptions}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        // Category navigation must remain available even when the
        // product query is empty or temporarily fails. The category
        // endpoint is the source of truth for this control.
        disabled={categories.length === 0}
      />

      <section className="bg-white pt-6 pb-12">
        <Container>
          {/* Filters stay available on the line step too, so the search can be
              refined at every level of the taxonomy. */}
          <div className="flex gap-9">
            {isDesktop && (
              <CatalogSidebar
                open={sidebarOpen}
                onOpenChange={changeSidebarOpen}
                activeCategory={activeCategory}
                onCategoryChange={setActiveCategory}
                activeLine={activeLine}
                onLineChange={setActiveLine}
                sort={sort}
                onSortChange={setSort}
                onClear={clearFilters}
                typeFilterOptions={typeFilterOptions}
                productLines={productLines}
                showDiscontinued={showDiscontinued}
                onShowDiscontinuedChange={setShowDiscontinued}
                showExport={showExport}
                onShowExportChange={setShowExport}
              />
            )}

            <div className="min-w-0 flex-1">
              <CatalogActions
                filtersOpen={sidebarOpen}
                activeFilterCount={activeFilterCount}
                onToggleFilters={() => setSidebarOpen(true)}
                onOpenCompare={openCompareEmpty}
                hasCategory={hasLines}
                showAll={showAll}
                onShowAll={() => setShowAll(true)}
                onBackToLines={() => setShowAll(false)}
              />

              {!isDesktop && (
                <CatalogMobileFilterSheet
                  open={sidebarOpen}
                  onOpenChange={changeSidebarOpen}
                  activeCategory={activeCategory}
                  onCategoryChange={setActiveCategory}
                  activeLine={activeLine}
                  onLineChange={setActiveLine}
                  sort={sort}
                  onSortChange={setSort}
                  onClear={clearFilters}
                  typeFilterOptions={typeFilterOptions}
                  productLines={productLines}
                  showDiscontinued={showDiscontinued}
                  onShowDiscontinuedChange={setShowDiscontinued}
                  showExport={showExport}
                  onShowExportChange={setShowExport}
                />
              )}

              {isLineCardsView ? (
                <CatalogLinesGrid
                  lines={lineCards?.lines ?? []}
                  onSelectLine={setActiveLine}
                />
              ) : (
                <CatalogProductsList
                  products={productCards}
                  currentPage={page}
                  categoryId={activeCategoryRecord?.id}
                  positionOffset={
                    (page - 1) * (catalog?.pageSize ?? productCards.length)
                  }
                  searchTerm={search.trim() || undefined}
                  resultCount={catalog?.total ?? 0}
                  totalPages={catalog?.totalPages ?? 0}
                  onPageChange={setPage}
                  isCatalogEmpty={isCatalogEmpty}
                />
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* Compare modal overlay */}
      <CompareModal />
    </div>
  );
}

export function CatalogContent({
  categories,
  catalog,
  lineCards = null,
}: CatalogContentProps) {
  return (
    <CatalogContentInner
      categories={categories}
      catalog={catalog}
      lineCards={lineCards}
    />
  );
}
