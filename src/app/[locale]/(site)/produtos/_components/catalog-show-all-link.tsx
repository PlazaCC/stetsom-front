"use client";

import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

interface CatalogShowAllLinkProps {
  /** True when a category is chosen (the "all lines" shortcut only makes sense there). */
  hasCategory: boolean;
  /** True when the category's "all products" view is currently shown. */
  showAll: boolean;
  onShowAll: () => void;
  onBackToLines: () => void;
  className?: string;
}

/**
 * Text link next to the filters button. In a category (or one of its lines) it
 * jumps to every product of the category; while that "all products" view is
 * open it becomes the explicit way back to the category's lines.
 */
export function CatalogShowAllLink({
  hasCategory,
  showAll,
  onShowAll,
  onBackToLines,
  className,
}: CatalogShowAllLinkProps) {
  const t = useTranslations("Catalog");

  if (!hasCategory) return null;

  return (
    <button
      type="button"
      onClick={showAll ? onBackToLines : onShowAll}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:underline",
        className,
      )}
    >
      {showAll && <ArrowLeft size={14} aria-hidden />}
      {showAll ? t("backToLines") : t("showAllLines")}
    </button>
  );
}
