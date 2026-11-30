"use client";

import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { CatalogShowAllLink } from "./catalog-show-all-link";
import { CompareTriggerButton } from "./product-compare/compare-trigger-button";

interface CatalogMobileActionsProps {
  onToggleFilters: () => void;
  hasCategory: boolean;
  showAll: boolean;
  onShowAll: () => void;
  onBackToLines: () => void;
}

export function CatalogMobileActions({
  onToggleFilters,
  hasCategory,
  showAll,
  onShowAll,
  onBackToLines,
}: CatalogMobileActionsProps) {
  const t = useTranslations("Catalog");

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-3 lg:hidden">
      <Button
        data-catalog-filter-trigger
        variant="outline"
        onClick={onToggleFilters}
        className="h-9 shrink-0 gap-2 rounded-sm px-3 text-sm"
      >
        <SlidersHorizontal size={14} />
        {t("filters")}
      </Button>
      <CompareTriggerButton />
      {/* Own row on narrow screens so it never squeezes the two buttons. */}
      <CatalogShowAllLink
        hasCategory={hasCategory}
        showAll={showAll}
        onShowAll={onShowAll}
        onBackToLines={onBackToLines}
        className="order-last w-full"
      />
    </div>
  );
}
