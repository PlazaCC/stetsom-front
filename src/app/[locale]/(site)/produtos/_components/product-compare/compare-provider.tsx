"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import type { ProductCardItem } from "@/api/stetsom/model";
import { recordSiteEvent } from "@/lib/analytics";

/** Minimal product shape the compare flow needs to seed a column. */
export type ComparePreview = Pick<
  ProductCardItem,
  "id" | "slug" | "name" | "category" | "thumbnail_url"
>;

export type CompareMode = "idle" | "comparing";

/** Index of a comparison column (0 = left, 1 = right). */
export type CompareSlotIndex = 0 | 1;

export interface CompareContextValue {
  mode: CompareMode;
  /**
   * The two comparison columns, as product slugs. `null` means the column is
   * empty and should render its embedded same-category selector instead.
   */
  slots: [string | null, string | null];
  /** Filter sidebar open state (shared across the catalog chrome). */
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  /** Open the comparison popup seeded with `product` in the first column. */
  openCompare: (product: ComparePreview) => void;
  /** Open the comparison popup with both product columns empty. */
  openCompareEmpty: () => void;
  /** Close the popup and reset both columns. */
  closeCompare: () => void;
  /** Put a product into a column (fills an empty slot or replaces a filled one). */
  setSlot: (index: CompareSlotIndex, product: ComparePreview) => void;
  /** Empty a column, re-opening its embedded selector. */
  clearSlot: (index: CompareSlotIndex) => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function useCompareContext(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error("useCompareContext must be used within a CompareProvider");
  }
  return ctx;
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();

  // URL bridge: deep-link from the product detail page ("Comparar" button)
  // arrives with ?first_comparation_product_slug=<slug>. Seed the first column
  // synchronously so the popup opens straight into comparison, with no flash of
  // the idle catalog. The column fetches its own details from the slug.
  const [initialSlug] = useState(() =>
    searchParams.get("first_comparation_product_slug"),
  );

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mode, setMode] = useState<CompareMode>(
    initialSlug ? "comparing" : "idle",
  );
  const [slots, setSlots] = useState<[string | null, string | null]>(
    initialSlug ? [initialSlug, null] : [null, null],
  );

  const openCompare = useCallback((product: ComparePreview) => {
    recordSiteEvent("compare", { context: "open", productId: product.id });
    setSlots([product.slug, null]);
    setMode("comparing");
  }, []);

  const openCompareEmpty = useCallback(() => {
    recordSiteEvent("compare", { context: "open_empty" });
    setSlots([null, null]);
    setMode("comparing");
  }, []);

  const closeCompare = useCallback(() => {
    setMode("idle");
    setSlots([null, null]);
  }, []);

  const setSlot = useCallback(
    (index: CompareSlotIndex, product: ComparePreview) => {
      recordSiteEvent("compare", {
        context: "add",
        productId: product.id,
        comparisonSize: index + 1,
      });
      setSlots((prev) => {
        const next: [string | null, string | null] = [...prev];
        next[index] = product.slug;
        // Guard against the same product occupying both columns.
        const other = (1 - index) as CompareSlotIndex;
        if (next[other] === product.slug) next[other] = null;
        return next;
      });
    },
    [],
  );

  const clearSlot = useCallback((index: CompareSlotIndex) => {
    recordSiteEvent("compare", {
      context: "remove",
      comparisonSize: index + 1,
    });
    setSlots((prev) => {
      const next: [string | null, string | null] = [...prev];
      next[index] = null;
      return next;
    });
  }, []);

  const value = useMemo<CompareContextValue>(
    () => ({
      mode,
      slots,
      sidebarOpen,
      setSidebarOpen,
      openCompare,
      openCompareEmpty,
      closeCompare,
      setSlot,
      clearSlot,
    }),
    [
      mode,
      slots,
      sidebarOpen,
      openCompare,
      openCompareEmpty,
      closeCompare,
      setSlot,
      clearSlot,
    ],
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}
