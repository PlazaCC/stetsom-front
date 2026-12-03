"use client";

import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import { getCategoryFallbackIcon } from "@/lib/category-icons";

interface CategoryOption {
  name: string;
  slug: string;
  iconUrl?: string | null;
}

type CategoryIcon =
  | { kind: "lucide"; Icon: LucideIcon; size: number }
  | { kind: "image"; src: string; width: number; height: number };

function resolveCategoryIcon(cat: CategoryOption): CategoryIcon {
  if (cat.slug === "todos")
    return {
      kind: "lucide",
      Icon: getCategoryFallbackIcon(cat.slug),
      size: 32,
    };
  if (cat.iconUrl)
    return { kind: "image", src: cat.iconUrl, width: 96, height: 96 };
  return {
    kind: "lucide",
    Icon: getCategoryFallbackIcon(cat.slug),
    size: 67,
  };
}

interface CatalogCategoryBarProps {
  categories: CategoryOption[];
  activeCategory: string;
  onCategoryChange: (slug: string) => void;
  disabled?: boolean;
}

export function CatalogCategoryBar({
  categories,
  activeCategory,
  onCategoryChange,
  disabled = false,
}: CatalogCategoryBarProps) {
  return (
    <TooltipProvider delay={300}>
      <section className="border-b border-border bg-white py-4 lg:py-6">
        <Container className="scrollbar-none overflow-x-auto">
          <div className="flex w-max gap-3 lg:gap-5">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.slug;
              const icon = resolveCategoryIcon(cat);
              const stateTextClass = isActive
                ? "text-brand"
                : cn("text-brand-dark", !disabled && "group-hover:text-brand");
              return (
                <Tooltip key={cat.slug}>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onCategoryChange(cat.slug)}
                        className={cn(
                          "group flex size-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-center transition-colors lg:size-26 lg:gap-3 lg:px-2 lg:py-3",
                          isActive
                            ? "border-brand bg-brand/10"
                            : "border-border hover:border-brand hover:bg-brand/10",
                          disabled &&
                            "cursor-default opacity-60 hover:border-border hover:bg-transparent",
                        )}
                      />
                    }
                  >
                    <span className="flex h-10 w-full items-center justify-center lg:h-20">
                      {icon.kind === "lucide" ? (
                        <icon.Icon
                          size={isActive ? 24 : 22}
                          className={cn("shrink-0 lg:size-10", stateTextClass)}
                        />
                      ) : (
                        <Image
                          src={icon.src}
                          alt=""
                          width={icon.width}
                          height={icon.height}
                          className="h-auto max-h-11 w-auto max-w-full object-contain lg:max-h-18 lg:w-auto"
                        />
                      )}
                    </span>
                    <span
                      title={cat.name}
                      className={cn(
                        "block h-4 w-full max-w-full min-w-0 shrink-0 overflow-hidden font-sans text-2xs leading-4 font-medium text-ellipsis whitespace-nowrap lg:h-auto lg:text-sm lg:leading-tight",
                        stateTextClass,
                      )}
                    >
                      {cat.name}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>{cat.name}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </Container>
      </section>
    </TooltipProvider>
  );
}
