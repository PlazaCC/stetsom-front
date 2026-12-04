"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Search, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { CatalogShowAllLink } from "./catalog-show-all-link";

interface CatalogActionsProps {
  filtersOpen: boolean;
  activeFilterCount: number;
  onToggleFilters: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  hasCategory: boolean;
  showAll: boolean;
  onShowAll: () => void;
  onBackToLines: () => void;
}

export function CatalogActions({
  filtersOpen,
  activeFilterCount,
  onToggleFilters,
  search,
  onSearchChange,
  hasCategory,
  showAll,
  onShowAll,
  onBackToLines,
}: CatalogActionsProps) {
  const t = useTranslations("Catalog");
  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="flex w-full min-w-0 items-center gap-2 lg:max-w-md">
        <Button
          data-catalog-filter-trigger
          type="button"
          variant="outline"
          aria-haspopup="dialog"
          aria-expanded={filtersOpen}
          aria-label={
            hasActiveFilters
              ? t("filtersWithCount", { count: activeFilterCount })
              : undefined
          }
          onClick={onToggleFilters}
          className={cn(
            "h-9 shrink-0 gap-2 rounded-sm px-3 text-sm",
            hasActiveFilters && "border-brand",
          )}
        >
          <SlidersHorizontal size={14} aria-hidden />
          {t("filters")}
          {hasActiveFilters && (
            <span
              aria-hidden
              className="inline-flex size-5 items-center justify-center rounded-full bg-brand text-xs font-medium text-white"
            >
              {activeFilterCount}
            </span>
          )}
        </Button>
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-sm border border-border bg-white px-3 focus-within:border-brand">
          <Search
            size={16}
            aria-hidden
            className="shrink-0 text-muted-foreground"
          />
          <input
            type="search"
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-brand-dark outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>
      <CatalogShowAllLink
        hasCategory={hasCategory}
        showAll={showAll}
        onShowAll={onShowAll}
        onBackToLines={onBackToLines}
        className="w-full lg:w-auto"
      />
    </div>
  );
}
