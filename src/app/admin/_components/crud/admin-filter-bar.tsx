"use client";

import { Filter } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AdminSelect } from "./admin-input";
import { AdminSearchInput } from "./admin-search-input";

export function AdminFilterBar({
  children,
  summary,
  className,
}: {
  children: ReactNode;
  summary?: ReactNode;
  className?: string;
}) {
  return (
    <div className="space-y-2">
      <div
        className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}
      >
        {children}
      </div>
      {summary}
    </div>
  );
}

export function AdminFilterSearch(
  props: Omit<ComponentProps<typeof AdminSearchInput>, "className">,
) {
  return <AdminSearchInput {...props} className="w-72 max-w-full" />;
}

export function AdminFilterSelect({
  className,
  ...props
}: ComponentProps<typeof AdminSelect>) {
  return (
    <AdminSelect
      {...props}
      className={cn("w-fit max-w-full flex-none bg-card", className)}
    />
  );
}

export function AdminFilterTrigger({
  count,
  open,
  onOpen,
}: {
  count: number;
  open: boolean;
  onOpen: () => void;
}) {
  const activeLabel = count === 1 ? "filtro ativo" : "filtros ativos";
  return (
    <Button
      type="button"
      variant="outline"
      className={cn("h-9 gap-1.5 bg-card px-3", count > 0 && "border-primary")}
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={count ? `Filtros, ${count} ${activeLabel}` : undefined}
    >
      <Filter className="size-4" aria-hidden />
      Filtros
      {count > 0 && (
        <span
          aria-hidden
          className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
        >
          {count}
        </span>
      )}
    </Button>
  );
}
