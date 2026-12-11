"use client";

import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface AdminPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
  /** Hide the "N itens" count — use when the caller renders its own count. */
  hideCount?: boolean;
}

function buildPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | "...")[] = [1];

  if (current > 3) pages.push("...");

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);

  if (current < total - 2) pages.push("...");
  pages.push(total);

  return pages;
}

export function AdminPagination({
  page,
  pageSize,
  total,
  onPageChange,
  className,
  hideCount = false,
}: AdminPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (total <= pageSize) return null;

  const pages = buildPageNumbers(page, totalPages);

  const btnBase =
    "flex size-8 items-center justify-center rounded-md text-sm font-medium transition-colors";

  return (
    <nav
      aria-label="Paginação"
      className={cn(
        "flex items-center pt-2",
        hideCount ? "justify-end" : "justify-between",
        className,
      )}
    >
      {!hideCount && (
        <span className="text-xs text-muted-foreground">
          {total} {total === 1 ? "item" : "itens"}
        </span>
      )}

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label="Página anterior"
          className={cn(
            btnBase,
            "border border-border hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40",
          )}
        >
          <ChevronLeft className="size-4" />
        </button>

        {pages.map((p, i) =>
          p === "..." ? (
            <span
              key={`ellipsis-${i}`}
              className="flex size-8 items-center justify-center text-xs text-muted-foreground"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              aria-label={`Página ${p}`}
              className={cn(
                btnBase,
                p === page
                  ? "bg-foreground text-background"
                  : "border border-border text-foreground hover:bg-muted",
              )}
            >
              {p}
            </button>
          ),
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          aria-label="Próxima página"
          className={cn(
            btnBase,
            "border border-border hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40",
          )}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}
