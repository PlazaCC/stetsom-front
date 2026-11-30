import { cn } from "@/lib/utils";
import { Info } from "lucide-react";

/**
 * Recommended photo specs shown next to image uploaders in the CMS. Sizes are
 * the rendered slot sizes on the product page (2x for sharp retina displays).
 */
const GUIDANCE = {
  /** Product gallery photos (cover + extras) — rendered in a square slot. */
  gallery: {
    ratio: "1:1 (quadrada)",
    size: "mínimo 1200 × 1200 px (ideal 1600 × 1600 px)",
    tip: "A primeira foto é a capa do produto e aparece nos cards do catálogo.",
  },
  /** IMAGE block, layout "Imagem Full" — spans the page width. */
  full: {
    ratio: "16:9 (horizontal)",
    size: "mínimo 1600 px de largura (ideal 1920 × 1080 px)",
    tip: "A imagem ocupa toda a largura; mantenha o assunto principal no centro.",
  },
  /** IMAGE block, layout "Imagem Side" — half width next to the text. */
  side: {
    ratio: "4:3 ou 1:1",
    size: "mínimo 1000 px de largura (ideal 1200 × 900 px)",
    tip: "A imagem ocupa metade da largura no desktop e a largura total no mobile.",
  },
} as const;

export type ImageGuidanceVariant = keyof typeof GUIDANCE;

interface ImageGuidanceProps {
  variant: ImageGuidanceVariant;
  className?: string;
}

/** Help text with the recommended resolution and aspect ratio for photos. */
export function ImageGuidance({ variant, className }: ImageGuidanceProps) {
  const { ratio, size, tip } = GUIDANCE[variant];
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-md bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground",
        className,
      )}
    >
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <p>
        <span className="font-medium text-foreground">
          Recomendação de foto:
        </span>{" "}
        proporção {ratio}, {size}. Formatos JPG, PNG ou WebP, otimizados para a
        web. {tip}
      </p>
    </div>
  );
}
