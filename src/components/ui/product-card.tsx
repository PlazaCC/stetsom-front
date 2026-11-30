import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { GitCompareArrows } from "lucide-react";
import type { ComponentProps, MouseEvent } from "react";

type ProductCardHref = ComponentProps<typeof Link>["href"];

/** Status tag pinned to the top of a product (e.g. NOVO, DESCONTINUADO). */
export const productStatusBadgeVariants = cva(
  "rounded-sm px-2 py-0.5 font-sans-condensed text-2xs leading-tight font-black text-white uppercase",
  {
    variants: {
      tone: {
        new: "bg-brand",
        discontinued: "bg-brand-dark",
      },
    },
    defaultVariants: { tone: "new" },
  },
);

interface ProductCardProps {
  name: string;
  category: string;
  variants?: string[];
  badge?: string | null;
  /** Visual tone of the status badge. "new" is the brand red, "discontinued" a neutral dark. */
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

  const handleCompare = (event: MouseEvent<HTMLButtonElement>) => {
    // Sits inside the card's <Link>; keep it from navigating.
    event.preventDefault();
    event.stopPropagation();
    onCompare?.();
  };

  return (
    <Link
      href={href}
      className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-white transition-all hover:border-brand hover:shadow-md"
    >
      {/* Image area */}
      <div className="relative flex flex-1 items-center justify-center p-4">
        {img ? (
          <div className="relative h-32.5 w-full">
            <Image
              src={img}
              alt={name}
              fill
              sizes="160px"
              className="object-contain"
            />
          </div>
        ) : (
          <div className="h-20 w-24 rounded bg-muted" />
        )}

        {/* Status badge (e.g. NOVO, DESCONTINUADO) */}
        {badge && (
          <span
            className={cn(
              productStatusBadgeVariants({ tone: badgeTone }),
              "absolute top-2 right-2",
            )}
          >
            {badge}
          </span>
        )}

        {/* Compare trigger — revealed on hover (desktop) / always on touch. */}
        {onCompare && (
          <button
            type="button"
            onClick={handleCompare}
            title={compareLabel}
            className={cn(
              "absolute top-2 left-2 z-10 flex items-center gap-1 rounded-sm bg-brand px-2 py-1 font-sans-condensed text-2xs leading-tight font-black text-white uppercase shadow-xs transition-opacity hover:bg-brand-dark",
              "opacity-100 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100 md:focus-visible:opacity-100",
            )}
          >
            <GitCompareArrows size={12} />
            {compareLabel}
          </button>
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
