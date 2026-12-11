"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AdminActionDialog } from "./admin-action-dialog";

export function AdminFiltersDialog({
  title,
  open,
  onOpenChange,
  onApply,
  onClear,
  hasDraft,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: () => void;
  onClear: () => void;
  hasDraft: boolean;
  children: ReactNode;
}) {
  return (
    <AdminActionDialog
      title={title}
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      cancelAction={{
        label: "Cancelar",
        variant: "outline",
        onClick: () => onOpenChange(false),
      }}
      primaryAction={{ label: "Aplicar filtros", onClick: onApply }}
      footerStart={
        <Button
          type="button"
          variant="ghost"
          disabled={!hasDraft}
          onClick={onClear}
        >
          Limpar filtros
        </Button>
      }
    >
      {children}
    </AdminActionDialog>
  );
}
