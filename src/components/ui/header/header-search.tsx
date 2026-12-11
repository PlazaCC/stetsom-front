"use client";

import { usePathname, useRouter } from "@/i18n/navigation";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";
import { Loader2, Search } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ProductCardItem } from "@/api/stetsom/model";
import { productStatusBadgeVariants } from "@/components/ui/product-card";
import { recordSiteEvent } from "@/lib/analytics";
import { useSearchSuggestions } from "./use-search-suggestions";

// Catalog search executes a server render and an upstream API request. Waiting
// until typing settles avoids requesting a new catalog for every short pause.
const CATALOG_SEARCH_DEBOUNCE_MS = 750;

/** Desktop pill container — flat, translucent on the transparent header. */
const searchPillVariants = cva(
  // The border is always present (transparent over the hero) so only its
  // colour changes between states — toggling the border width/style would
  // flash and shift the box. Colour timing matches the bar (150ms easeInOut).
  "flex items-center gap-2 rounded-full border px-3 py-1.5 transition-[width,background-color,border-color] duration-150 ease-in-out focus-within:w-56",
  {
    variants: {
      isWhite: {
        true: "w-36 border-border bg-muted",
        false: "w-36 border-transparent bg-white/20",
      },
    },
    defaultVariants: { isWhite: true },
  },
);

const searchInputVariants = cva(
  "w-full bg-transparent font-sans text-sm outline-none",
  {
    variants: {
      variant: {
        desktop: "",
        mobile: "flex-1 py-2 text-foreground placeholder:text-muted-foreground",
      },
      isWhite: {
        true: "text-foreground placeholder:text-muted-foreground",
        false: "text-white placeholder:text-white/60",
      },
    },
    defaultVariants: { variant: "mobile", isWhite: true },
  },
);

interface HeaderSearchProps {
  variant: "desktop" | "mobile";
  /** Desktop only: header is on a light background (pill turns light). */
  isWhite?: boolean;
  /** Called after any navigation, so the parent can close mobile panels. */
  onNavigate?: () => void;
}

export function HeaderSearch({
  variant,
  isWhite = true,
  onNavigate,
}: HeaderSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const routeParams = useParams<{ category?: string; line?: string }>();
  const catalogScope = `${routeParams.category ?? ""}/${routeParams.line ?? ""}`;
  const { search: catalogSearch, setSearch: setCatalogSearch } =
    useCatalogFilters();
  const t = useTranslations("Header");
  const isCatalogPage =
    pathname === "/produtos" || pathname.startsWith("/produtos/");
  const [query, setQuery] = useState(catalogSearch);
  const [hasPendingCatalogEdit, setHasPendingCatalogEdit] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const queryRef = useRef(query);
  const catalogSearchRef = useRef(catalogSearch);
  const previousCatalogSearchRef = useRef(catalogSearch);
  const setCatalogSearchRef = useRef(setCatalogSearch);
  const lastCommittedSearchRef = useRef<string | null>(null);
  const catalogScopeRef = useRef(catalogScope);
  const wasCatalogPageRef = useRef(isCatalogPage);

  const { suggestions, remaining, isLoading, isActive } = useSearchSuggestions(
    isCatalogPage ? "" : query,
  );

  const showDropdown = !isCatalogPage && open && isActive;
  const hasMore = remaining > 0;

  // The input owns the raw text while the user edits. URL changes acknowledge
  // a committed query, or synchronize deliberate navigation (back/forward,
  // category or locale changes); stale route results never replace active text.
  useLayoutEffect(() => {
    queryRef.current = query;
    catalogSearchRef.current = catalogSearch;
    setCatalogSearchRef.current = setCatalogSearch;

    const scopeChanged = catalogScopeRef.current !== catalogScope;
    const enteredCatalog = !wasCatalogPageRef.current && isCatalogPage;
    const externallyChangedSearch =
      previousCatalogSearchRef.current !== catalogSearch;
    catalogScopeRef.current = catalogScope;
    previousCatalogSearchRef.current = catalogSearch;
    wasCatalogPageRef.current = isCatalogPage;

    if (scopeChanged || enteredCatalog) {
      lastCommittedSearchRef.current = null;
      setHasPendingCatalogEdit(false);
      queryRef.current = catalogSearch;
      setQuery(catalogSearch);
      return;
    }

    if (!isCatalogPage) return;

    if (hasPendingCatalogEdit) {
      if (
        externallyChangedSearch &&
        lastCommittedSearchRef.current !== catalogSearch
      ) {
        lastCommittedSearchRef.current = null;
        setHasPendingCatalogEdit(false);
        queryRef.current = catalogSearch;
        setQuery(catalogSearch);
        return;
      }
      if (
        lastCommittedSearchRef.current === catalogSearch &&
        queryRef.current.trim() === catalogSearch
      ) {
        lastCommittedSearchRef.current = null;
        setHasPendingCatalogEdit(false);
      }
      return;
    }

    if (queryRef.current !== catalogSearch) {
      queryRef.current = catalogSearch;
      setQuery(catalogSearch);
    }
  }, [
    catalogScope,
    catalogSearch,
    hasPendingCatalogEdit,
    isCatalogPage,
    query,
    setCatalogSearch,
  ]);

  useEffect(() => {
    if (!isCatalogPage || !hasPendingCatalogEdit) return;
    const normalizedQuery = query.trim();
    if (normalizedQuery === catalogSearchRef.current) {
      lastCommittedSearchRef.current = null;
      setHasPendingCatalogEdit(false);
      return;
    }
    const id = setTimeout(() => {
      if (queryRef.current.trim() !== normalizedQuery) return;
      lastCommittedSearchRef.current = normalizedQuery;
      setCatalogSearchRef.current(normalizedQuery);
    }, CATALOG_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [hasPendingCatalogEdit, isCatalogPage, query]);

  // ── close on outside click ─────────────────────────────────────────────
  useEffect(() => {
    if (!showDropdown) return;
    function onPointerDown(e: PointerEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [showDropdown]);

  function afterNavigate() {
    setOpen(false);
    onNavigate?.();
  }

  function goToCatalog(q: string) {
    router.push({ ...{ pathname: "/produtos" }, query: { q } });
    afterNavigate();
  }

  function goToProduct(slug: string) {
    const selected = suggestions.find((item) => item.slug === slug);
    const resultPosition = suggestions.findIndex((item) => item.slug === slug);
    recordSiteEvent("search_select", {
      term: query.trim().slice(0, 80),
      productId: selected?.id ?? "",
      context: "header",
      resultCount: suggestions.length + remaining,
      resultPosition: resultPosition + 1,
    });
    router.push({ pathname: "/produto/[slug]", params: { slug } });
    afterNavigate();
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = queryRef.current.trim();
    if (isCatalogPage) {
      lastCommittedSearchRef.current = q;
      setHasPendingCatalogEdit(q !== catalogSearchRef.current);
      setCatalogSearchRef.current(q);
      setOpen(false);
      onNavigate?.();
      return;
    }
    if (q) goToCatalog(q);
  }

  const isDesktop = variant === "desktop";

  return (
    <div ref={containerRef} className="relative">
      <form
        onSubmit={handleSubmit}
        className={cn(
          "flex items-center",
          isDesktop ? searchPillVariants({ isWhite }) : "gap-2",
        )}
      >
        <Search
          size={isDesktop ? 16 : 18}
          className={cn(
            "shrink-0",
            isDesktop && !isWhite ? "text-white/70" : "text-icon-muted",
          )}
        />
        <input
          name="q"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            const value = e.target.value;
            queryRef.current = value;
            setQuery(value);
            setHasPendingCatalogEdit(
              isCatalogPage && value.trim() !== catalogSearchRef.current,
            );
          }}
          onFocus={() => setOpen(true)}
          placeholder={t(
            isDesktop ? "searchPlaceholderShort" : "searchPlaceholder",
          )}
          className={searchInputVariants({ variant, isWhite })}
        />
      </form>

      {showDropdown && (
        <div
          // Mobile stays in flow: the mobile search panel scrolls (overflow-y-auto)
          // and would clip an absolutely positioned dropdown.
          className={cn(
            "z-50 overflow-hidden rounded-lg border border-border bg-white py-1 shadow-lg",
            isDesktop ? "absolute top-full right-0 mt-2 w-72" : "mt-2 w-full",
          )}
        >
          {isLoading ? (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-icon-muted">
              <Loader2 size={14} className="animate-spin" />
              <span>{t("searching")}</span>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-3 py-3 text-xs text-icon-muted">
              {t("noResults")}
            </div>
          ) : (
            <>
              {suggestions.map((item) => (
                <SuggestionRow
                  key={item.id}
                  item={item}
                  onSelect={() => goToProduct(item.slug)}
                />
              ))}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => goToCatalog(query.trim())}
                  className="flex w-full items-center justify-center border-t border-border px-3 py-2.5 font-sans-condensed text-xs font-black text-brand uppercase transition-colors hover:bg-muted"
                >
                  {t("viewMore", { count: remaining })}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Suggestion Row ───────────────────────────────────────────────────────────

function SuggestionRow({
  item,
  onSelect,
}: {
  item: ProductCardItem;
  onSelect: () => void;
}) {
  const t = useTranslations("Header");

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
        {item.thumbnail_url ? (
          <Image
            src={item.thumbnail_url}
            alt={item.name}
            width={40}
            height={40}
            className="h-full w-full object-contain"
          />
        ) : (
          <Search size={14} className="text-icon-muted" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-sans-condensed text-sm font-black text-brand-dark uppercase">
          {item.name}
        </span>
        <span className="flex items-end justify-between gap-2">
          <span className="min-w-0 truncate text-xs text-muted-foreground">
            {item.sku ?? item.category}
          </span>
          {item.is_discontinued && (
            <span
              className={cn(
                productStatusBadgeVariants({ tone: "discontinued" }),
                "shrink-0",
              )}
            >
              {t("discontinued")}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
