"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeftRight, X } from "lucide-react";
import { useCompareContext, type CompareSlotIndex } from "./compare-provider";
import { CompareColumn } from "./compare-column";
import { CompareColumnSelector } from "./compare-column-selector";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getApiProductsSlug } from "@/api/stetsom/endpoints/products-public/products-public";
import type {
  LocaleInput,
  ProductImage,
  PublicVariant,
} from "@/api/stetsom/model";
import { SpecValue } from "@/components/ui/spec-value";
import { toApiLocale } from "@/i18n/locale";
import Image from "next/image";
import { entriesForAttribute } from "@/lib/specs/matrix";
import { buildSpecSections, hasGroupedSections } from "@/lib/specs/table";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { recordSiteEvent } from "@/lib/analytics";

/** Fetches full product details for a slug using the public API. */
function useProductDetail(slug: string | null, locale: LocaleInput) {
  return useQuery({
    queryKey: ["compare-product", slug, locale],
    queryFn: ({ signal }) => getApiProductsSlug(slug!, { locale }, signal),
    enabled: !!slug,
  });
}

interface CompareProductData {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  category: string;
  images: ProductImage[];
  variants: PublicVariant[];
}

function CompareColumnSkeleton() {
  return (
    <div className="flex min-w-0 flex-1 flex-col rounded-lg border border-border bg-white p-4">
      <Skeleton className="mb-3 h-48 w-full rounded-md sm:h-56" />
      <Skeleton className="mb-2 h-3 w-20" />
      <Skeleton className="mb-3 h-5 w-40" />
      <Skeleton className="mb-2 h-3 w-full" />
      <Skeleton className="mb-2 h-3 w-3/4" />
      <Skeleton className="mt-4 h-20 w-full" />
    </div>
  );
}

/** Error placeholder for a column whose product failed to load. */
function CompareColumnError({ onReplace }: { onReplace: () => void }) {
  const t = useTranslations("Catalog");
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-white p-8 text-center">
      <p className="font-sans text-sm text-muted-foreground">
        {t("compareLoadError")}
      </p>
      <Button variant="brand-outline" size="sm" onClick={onReplace}>
        <ArrowLeftRight size={14} />
        {t("compareReplace")}
      </Button>
    </div>
  );
}

export function CompareExpanded() {
  const t = useTranslations("Catalog");
  const apiLocale = toApiLocale(useLocale());
  const { slots, closeCompare, setSlot, clearSlot } = useCompareContext();

  const [slugA, slugB] = slots;

  const resultA = useProductDetail(slugA, apiLocale);
  const resultB = useProductDetail(slugB, apiLocale);

  const dataA = resultA.data;
  const dataB = resultB.data;

  const productA: CompareProductData | null =
    slugA && dataA?.product
      ? {
          id: dataA.product.id,
          slug: slugA,
          name: dataA.product.name,
          description: dataA.product.description,
          category: dataA.category?.name ?? "",
          images: dataA.product.images ?? [],
          variants: dataA.product.variants ?? [],
        }
      : null;

  const productB: CompareProductData | null =
    slugB && dataB?.product
      ? {
          id: dataB.product.id,
          slug: slugB,
          name: dataB.product.name,
          description: dataB.product.description,
          category: dataB.category?.name ?? "",
          images: dataB.product.images ?? [],
          variants: dataB.product.variants ?? [],
        }
      : null;

  const selectedSlugs = slots.filter((s): s is string => Boolean(s));
  const reportedComparisons = useRef(new Set<string>());
  const productAId = productA?.id;
  const productBId = productB?.id;

  useEffect(() => {
    if (!productAId || !productBId) return;
    const productSet = [productAId, productBId]
      .sort((left, right) => left.localeCompare(right, "en"))
      .join(",");
    if (reportedComparisons.current.has(productSet)) return;
    reportedComparisons.current.add(productSet);
    recordSiteEvent("compare", {
      context: "compare",
      productSet,
      comparisonSize: 2,
    });
  }, [productAId, productBId]);

  /** Renders a single column: product card, selector, skeleton, or error. */
  const renderColumn = (index: CompareSlotIndex) => {
    const slug = slots[index];
    const result = index === 0 ? resultA : resultB;
    const product = index === 0 ? productA : productB;

    if (slug) {
      if (product) {
        return (
          <CompareColumn product={product} onReplace={() => clearSlot(index)} />
        );
      }
      if (result.isError) {
        return <CompareColumnError onReplace={() => clearSlot(index)} />;
      }
      return <CompareColumnSkeleton />;
    }

    // Empty slot → embedded same-category selector, anchored by the other column.
    const otherIndex = (1 - index) as CompareSlotIndex;
    const otherSlug = slots[otherIndex];
    const otherResult = otherIndex === 0 ? resultA : resultB;
    const otherData = otherIndex === 0 ? dataA : dataB;
    const categorySlug = otherSlug ? (otherData?.category?.slug ?? null) : null;
    const categoryName = otherSlug ? (otherData?.category?.name ?? null) : null;
    const awaitingCategory =
      !!otherSlug && !categorySlug && !otherResult.isError;

    return (
      <CompareColumnSelector
        categorySlug={categorySlug}
        categoryName={categoryName}
        awaitingCategory={awaitingCategory}
        excludeSlugs={selectedSlugs}
        onSelect={(product) => setSlot(index, product)}
      />
    );
  };

  const bothSlotsFilled = !!slugA && !!slugB;
  const bothLoaded = !!productA && !!productB;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-card bg-white shadow-sm">
      <DialogHeader className="flex-row items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-6 sm:py-4">
        <DialogTitle className="min-w-0 font-sans-condensed text-xs font-black text-brand-dark uppercase sm:text-sm">
          {t("compare")}
        </DialogTitle>
        <button
          type="button"
          onClick={closeCompare}
          className="flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-brand-dark focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm"
        >
          <X size={14} className="sm:hidden" />
          <X size={16} className="hidden sm:block" />
          {t("compareClose")}
        </button>
      </DialogHeader>

      <DialogBody className="p-3 sm:p-4">
        {/* Desktop: two columns side by side */}
        <div className="hidden gap-4 md:flex md:flex-row">
          {renderColumn(0)}
          {renderColumn(1)}
        </div>

        {/* Mobile */}
        <div className="flex flex-col gap-3 md:hidden">
          {bothSlotsFilled ? (
            bothLoaded ? (
              <UnifiedCompareMobile
                productA={productA}
                productB={productB}
                onReplaceA={() => clearSlot(0)}
                onReplaceB={() => clearSlot(1)}
              />
            ) : resultA.isError || resultB.isError ? (
              <>
                {renderColumn(0)}
                {renderColumn(1)}
              </>
            ) : (
              <>
                <CompareColumnSkeleton />
                <CompareColumnSkeleton />
              </>
            )
          ) : (
            <>
              {renderColumn(0)}
              {renderColumn(1)}
            </>
          )}
        </div>
      </DialogBody>
    </div>
  );
}

/** Compact mobile: product header chip with image, name, variant selector. */
function MobileProductHeader({
  product,
  variantId,
  onVariantChange,
  onReplace,
}: {
  product: CompareProductData;
  variantId: string;
  onVariantChange: (id: string) => void;
  onReplace: () => void;
}) {
  const t = useTranslations("Catalog");
  const sorted = [...product.variants].sort((a, b) => a.order - b.order);
  const sortedImages = [...product.images]
    .filter((i) => i.image_url)
    .sort((a, b) => a.order - b.order);
  const thumb = sortedImages[0]?.image_url ?? null;

  return (
    <div className="flex min-w-0 flex-1 flex-col rounded border border-border p-2">
      <Button
        variant="ghost"
        size="xs"
        onClick={onReplace}
        className="mb-1 h-auto self-start px-1.5 py-0.5 text-2xs"
        title={t("compareReplace")}
      >
        <ArrowLeftRight size={10} />
        <span className="hidden sm:inline">{t("compareReplace")}</span>
      </Button>
      <div className="flex items-center gap-2">
        {thumb ? (
          <Image
            src={thumb}
            alt={product.name}
            width={48}
            height={40}
            className="h-10 w-12 shrink-0 object-contain"
          />
        ) : (
          <div className="h-10 w-12 shrink-0 rounded bg-muted" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-sans-condensed text-xs leading-tight font-black text-brand-dark uppercase">
            {product.name}
          </p>
          <p className="font-sans text-2xs text-muted-foreground">
            {product.category}
          </p>
        </div>
      </div>
      {sorted.length > 1 && (
        <select
          value={variantId}
          onChange={(e) => onVariantChange(e.target.value)}
          className="mt-1 h-7 w-full appearance-none rounded-sm border border-border bg-card px-1.5 pr-5 text-2xs font-semibold text-brand-dark outline-none"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23999999' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "right 4px center",
            backgroundSize: "10px",
          }}
        >
          {sorted.map((v) => (
            <option key={v.variant_id} value={v.variant_id}>
              {v.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

/** Mobile unified comparison: stacked product headers + single specs table. */
function UnifiedCompareMobile({
  productA,
  productB,
  onReplaceA,
  onReplaceB,
  className,
}: {
  productA: CompareProductData;
  productB: CompareProductData;
  onReplaceA: () => void;
  onReplaceB: () => void;
  className?: string;
}) {
  const t = useTranslations("Catalog");

  const defaultA =
    [...productA.variants].sort((a, b) => a.order - b.order)[0]?.variant_id ??
    "";
  const defaultB =
    [...productB.variants].sort((a, b) => a.order - b.order)[0]?.variant_id ??
    "";

  const [variantA, setVariantA] = useState<string>(defaultA);
  const [variantB, setVariantB] = useState<string>(defaultB);

  const sortedA = [...productA.variants].sort((a, b) => a.order - b.order);
  const sortedB = [...productB.variants].sort((a, b) => a.order - b.order);

  const activeA = sortedA.find((v) => v.variant_id === variantA) ?? sortedA[0];
  const activeB = sortedB.find((v) => v.variant_id === variantB) ?? sortedB[0];

  // Unified layout: the groups and attributes of every variant of BOTH
  // products. Compared products share a category, so their groups line up;
  // anything only one of them records still gets a row, with "—" on the other.
  const specSections = buildSpecSections([
    ...productA.variants,
    ...productB.variants,
  ]);
  const showGroupTitles = hasGroupedSections(specSections);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {/* Side-by-side product headers */}
      <div className="flex gap-2">
        <MobileProductHeader
          product={productA}
          variantId={variantA}
          onVariantChange={setVariantA}
          onReplace={onReplaceA}
        />
        <MobileProductHeader
          product={productB}
          variantId={variantB}
          onVariantChange={setVariantB}
          onReplace={onReplaceB}
        />
      </div>

      {/* Unified specs table */}
      {specSections.length > 0 && (
        <div className="overflow-hidden rounded border border-border">
          {/* Table header */}
          <div className="grid grid-cols-[2fr_1fr_1fr] bg-brand-dark">
            <span className="px-2 py-1.5 font-sans text-2xs font-bold text-white uppercase">
              {t("compareVariant")}
            </span>
            <span className="truncate px-1 py-1.5 text-center font-sans text-2xs font-bold text-white uppercase">
              {activeA?.name ?? productA.name}
            </span>
            <span className="truncate px-1 py-1.5 text-center font-sans text-2xs font-bold text-white uppercase">
              {activeB?.name ?? productB.name}
            </span>
          </div>

          {/* Spec rows, grouped like the product page */}
          {specSections.map((section) => (
            <div key={section.group_id ?? "ungrouped"}>
              {showGroupTitles && (
                <div className="border-b border-border bg-white px-2 pt-2.5 pb-1 font-sans-condensed text-2xs font-black text-brand-dark uppercase">
                  {section.group_name ?? t("compareOtherSpecs")}
                </div>
              )}
              {section.rows.map(({ attribute_id, attribute_name }, i) => (
                <div
                  key={attribute_id}
                  className={cn(
                    "grid grid-cols-[2fr_1fr_1fr]",
                    i % 2 === 0 ? "bg-muted/50" : "bg-white",
                  )}
                >
                  <span className="px-2 py-1.5 font-sans text-2xs font-medium wrap-break-word text-brand-dark capitalize">
                    {attribute_name ?? attribute_id}
                  </span>
                  <SpecValue
                    size="compact"
                    entries={entriesForAttribute(
                      activeA?.attributes,
                      attribute_id,
                    )}
                    className="justify-center px-1 py-1.5 text-center font-sans text-2xs text-text-subtle"
                  />
                  <SpecValue
                    size="compact"
                    entries={entriesForAttribute(
                      activeB?.attributes,
                      attribute_id,
                    )}
                    className="justify-center border-l border-border px-1 py-1.5 text-center font-sans text-2xs text-text-subtle"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
