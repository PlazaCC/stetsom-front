"use client";

import { cn } from "@/lib/utils";
import {
  ANALYTICS_CONSENT_EVENT,
  hasAnalyticsConsent,
  recordSiteEvent,
} from "@/lib/analytics";
import { cva } from "class-variance-authority";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { GitCompareArrows } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type MouseEvent,
} from "react";

type ProductCardHref = ComponentProps<typeof Link>["href"];

/** Status tag pinned to the top of a product (e.g. NOVO, DESCONTINUADO). */
export const productStatusBadgeVariants = cva(
  "rounded-sm px-2 py-0.5 font-sans-condensed leading-tight text-white uppercase",
  {
    variants: {
      tone: {
        new: "bg-brand text-2xs font-black",
        discontinued: "bg-neutral-500 text-[0.625rem] font-normal",
      },
    },
    defaultVariants: { tone: "new" },
  },
);

interface ProductCardProps {
  analyticsProductId: string;
  analyticsCategoryId?: string;
  analyticsPosition?: number;
  analyticsSource?: string;
  analyticsSearchTerm?: string;
  analyticsResultCount?: number;
  name: string;
  category: string;
  variants?: string[];
  badge?: string | null;
  /** Visual tone of the status badge. "new" is brand red, "discontinued" is neutral gray. */
  badgeTone?: "new" | "discontinued";
  img?: string;
  href?: ProductCardHref;
  variantDirection?: "row" | "column";
  /**
   * When provided, a "Comparar" button appears in the top-left corner on hover
   * (always visible on touch devices) that opens the comparison popup instead
   * of navigating. Only wired where a CompareProvider is present (the catalog).
   */
  onCompare?: () => void;
  compareLabel?: string;
}

export function ProductCard({
  analyticsProductId,
  analyticsCategoryId,
  analyticsPosition,
  analyticsSource,
  analyticsSearchTerm,
  analyticsResultCount,
  name,
  category,
  variants,
  badge,
  badgeTone = "new",
  img,
  href = { pathname: "/produtos" },
  variantDirection = "row",
  onCompare,
  compareLabel = "Comparar",
}: ProductCardProps) {
  const uniqueVariants = variants ? Array.from(new Set(variants)) : [];
  const cardRef = useRef<HTMLAnchorElement>(null);
  const impressionVisible = useRef(false);
  const impressionTracked = useRef(false);
  const productId = analyticsProductId;
  const source = analyticsSource ?? (onCompare ? "catalog" : "product_list");
  const analyticsDimensions = useMemo(
    () => ({
      productId,
      source,
      ...(analyticsCategoryId ? { categoryId: analyticsCategoryId } : {}),
      ...(typeof analyticsPosition === "number" &&
      Number.isInteger(analyticsPosition) &&
      analyticsPosition > 0
        ? { position: analyticsPosition }
        : {}),
    }),
    [analyticsCategoryId, analyticsPosition, productId, source],
  );

  useEffect(() => {
    const element = cardRef.current;
    if (!element || !productId || !("IntersectionObserver" in window)) return;
    const recordImpression = () => {
      if (
        !impressionVisible.current ||
        impressionTracked.current ||
        !hasAnalyticsConsent()
      ) {
        return;
      }
      recordSiteEvent("product_impression", analyticsDimensions);
      impressionTracked.current = true;
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        impressionVisible.current = Boolean(
          entry?.isIntersecting && entry.intersectionRatio >= 0.5,
        );
        recordImpression();
      },
      { threshold: 0.5 },
    );
    window.addEventListener(ANALYTICS_CONSENT_EVENT, recordImpression);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, recordImpression);
    };
  }, [analyticsDimensions, productId]);

  const handleCompare = (event: MouseEvent<HTMLButtonElement>) => {
    // Sits inside the card's <Link>; keep it from navigating.
    event.preventDefault();
    event.stopPropagation();
    onCompare?.();
  };

  return (
    <Link
      ref={cardRef}
      href={href}
      onClick={() => {
        if (productId) {
          recordSiteEvent("product_click", {
            ...analyticsDimensions,
          });
          const term = analyticsSearchTerm?.trim();
          if (source === "catalog" && term) {
            recordSiteEvent("search_select", {
              term: term.slice(0, 80),
              productId,
              context: "catalog",
              resultCount: analyticsResultCount ?? 0,
              resultPosition: analyticsPosition ?? 1,
            });
          }
        }
      }}
      className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-white transition-all hover:border-brand hover:shadow-md"
    >
      {/* Image area */}
      <div className="relative aspect-square w-full shrink-0">
        {img ? (
          <Image
            src={img}
            alt={name}
            fill
            sizes="(min-width: 1280px) 20vw, (min-width: 768px) 28vw, 45vw"
            className="object-contain p-4"
          />
        ) : (
          <div className="absolute inset-1/4 rounded bg-muted" />
        )}

        {onCompare && (
          <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex flex-wrap items-start justify-end gap-1">
            <button
              type="button"
              onClick={handleCompare}
              title={compareLabel}
              className={cn(
                "pointer-events-auto mr-auto flex items-center gap-1 rounded-sm bg-brand px-2 py-1 font-sans-condensed text-2xs leading-tight font-black text-white uppercase shadow-xs transition-opacity hover:bg-brand-dark",
                "opacity-100 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100 md:focus-visible:opacity-100",
              )}
            >
              <GitCompareArrows size={12} />
              {compareLabel}
            </button>
          </div>
        )}
        {badge && (
          <span
            className={cn(
              "absolute z-10",
              badgeTone === "discontinued"
                ? "bottom-2 left-2"
                : "top-2 right-2",
              productStatusBadgeVariants({ tone: badgeTone }),
            )}
          >
            {badge}
          </span>
        )}
      </div>

      {/* Bottom info area */}
      <div
        className={cn(
          "flex justify-between border-t border-border bg-card p-3",
          variantDirection === "column" && "flex-col gap-2",
        )}
      >
        <div>
          <div className="font-sans-condensed text-2xs font-black text-brand uppercase">
            {category}
          </div>
          <div className="font-sans-condensed text-base leading-tight font-black text-brand-dark uppercase">
            {name}
          </div>
        </div>
        {uniqueVariants.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {uniqueVariants.map((v) => (
              <span
                key={v}
                className="rounded-lg border border-border bg-muted px-1.5 py-0.5 text-2xs font-bold text-text-subtle"
              >
                {v}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
