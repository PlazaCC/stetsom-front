"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { getApiProducts } from "@/api/stetsom/endpoints/products-public/products-public";
import type { ProductCardItem } from "@/api/stetsom/model";
import { toApiLocale } from "@/i18n/locale";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ComparePreview } from "./compare-provider";

interface CompareColumnSelectorProps {
  /** Category slug that constrains the search (same-category rule). */
  categorySlug: string | null;
  /** Category display name, for the hint line. */
  categoryName: string | null;
  /**
   * True while the anchoring column's category is still resolving. The selector
   * waits instead of briefly listing products from every category.
   */
  awaitingCategory: boolean;
  /** Slugs already placed in a column — excluded from the results. */
  excludeSlugs: string[];
  onSelect: (product: ComparePreview) => void;
  className?: string;
}

const SEARCH_DEBOUNCE_MS = 300;

export function CompareColumnSelector({
  categorySlug,
  categoryName,
  awaitingCategory,
  excludeSlugs,
  onSelect,
  className,
}: CompareColumnSelectorProps) {
  const t = useTranslations("Catalog");
  const locale = toApiLocale(useLocale());

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebounced(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [search]);

  const query = useQuery({
    queryKey: ["compare-selector", categorySlug, debounced, locale],
    queryFn: ({ signal }) =>
      getApiProducts(
        {
          locale,
          category: categorySlug ?? undefined,
          q: debounced || undefined,
          include_discontinued: false,
          page: 1,
          pageSize: 24,
          sort: debounced ? "relevance" : "newest",
        },
        signal,
      ),
    enabled: !awaitingCategory,
    placeholderData: keepPreviousData,
  });

  const results = (query.data?.items ?? []).filter(
    (item) => !excludeSlugs.includes(item.slug),
  );

  const handleSelect = (item: ProductCardItem) => {
    onSelect({
      id: item.id,
      slug: item.slug,
      name: item.name,
      category: item.category,
      thumbnail_url: item.thumbnail_url,
    });
  };

  const showSkeletons = awaitingCategory || query.isPending || query.isFetching;

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col rounded-lg border border-dashed border-brand/40 bg-card/40",
        className,
      )}
    >
      {/* Header */}
      <div className="flex flex-col gap-0.5 border-b border-border px-4 pt-4 pb-3">
        <span className="font-sans-condensed text-sm font-black text-brand-dark uppercase">
          {t("compareSelectorTitle")}
        </span>
        <span className="font-sans text-2xs text-muted-foreground">
          {categoryName
            ? t("compareSelectorHint", { category: categoryName })
            : t("compareSelectorHintAny")}
        </span>
      </div>

      {/* Search */}
      <div className="relative px-4 pt-3 pb-2">
        <Search
          size={14}
          className="pointer-events-none absolute top-1/2 left-6 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("compareSelectorPlaceholder")}
          aria-label={t("compareSelectorPlaceholder")}
          className="h-9 pl-8"
        />
      </div>

      {/* Results */}
      <div className="flex max-h-72 min-h-48 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-2 md:max-h-[22rem]">
        {showSkeletons ? (
          Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-2 rounded-md p-2">
              <Skeleton className="h-10 w-10 shrink-0 rounded" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-2.5 w-1/3" />
              </div>
            </div>
          ))
        ) : query.isError ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
            <p className="font-sans text-2xs text-muted-foreground">
              {t("compareLoadError")}
            </p>
            <button
              type="button"
              onClick={() => query.refetch()}
              className="font-sans text-2xs font-semibold text-brand underline"
            >
              {t("compareRetry")}
            </button>
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-4 text-center">
            <p className="font-sans text-2xs text-muted-foreground">
              {t("compareSelectorEmpty")}
            </p>
          </div>
        ) : (
          results.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item)}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-transparent p-2 text-left transition-colors hover:border-brand hover:bg-white"
            >
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded bg-white">
                {item.thumbnail_url ? (
                  <Image
                    src={item.thumbnail_url}
                    alt={item.name}
                    width={40}
                    height={40}
                    className="max-h-full max-w-full object-contain p-0.5"
                  />
                ) : (
                  <div className="h-6 w-6 rounded bg-muted" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans-condensed text-xs leading-tight font-black text-brand-dark uppercase">
                  {item.name}
                </p>
                <p className="truncate font-sans text-2xs text-muted-foreground">
                  {item.category}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
