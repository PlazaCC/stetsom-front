"use client";

import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { CatalogShowAllLink } from "./catalog-show-all-link";
import { CompareTriggerButton } from "./product-compare/compare-trigger-button";

interface CatalogDesktopActionsProps {
  onToggleFilters: () => void;
  hasCategory: boolean;
  showAll: boolean;
  onShowAll: () => void;
  onBackToLines: () => void;
}

export function CatalogDesktopActions({
  onToggleFilters,
  hasCategory,
  showAll,
  onShowAll,
  onBackToLines,
}: CatalogDesktopActionsProps) {
  const t = useTranslations("Catalog");

  return (
    <div className="mb-4 hidden items-center justify-between gap-3 lg:flex">
      <div className="flex min-w-0 items-center gap-4">
        <Button
          data-catalog-filter-trigger
          variant="outline"
          onClick={onToggleFilters}
          className="h-9 shrink-0 gap-2 rounded-sm px-3 text-sm"
        >
          <SlidersHorizontal size={14} />
          {t("filters")}
        </Button>
        <CatalogShowAllLink
          hasCategory={hasCategory}
          showAll={showAll}
          onShowAll={onShowAll}
          onBackToLines={onBackToLines}
        />
      </div>
      <CompareTriggerButton />
    </div>
  );
}
