"use client";

import { useId } from "react";
import type { Category } from "@/api/stetsom/model";
import { AdminActionDialog } from "@/app/admin/_components/crud/admin-action-dialog";
import {
  AdminLabel,
  AdminSelect,
} from "@/app/admin/_components/crud/admin-input";
import { Button } from "@/components/ui/button";
import {
  LOCALE_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
  type ProductFilters,
} from "./product-filters";

function FilterField({
  label,
  value,
  onChange,
  disabled,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <AdminSelect
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </AdminSelect>
    </div>
  );
}

function BooleanFilter({
  label,
  value,
  onChange,
  yes = "Sim",
  no = "Não",
}: {
  label: string;
  value: boolean | undefined;
  onChange: (value: boolean | undefined) => void;
  yes?: string;
  no?: string;
}) {
  return (
    <FilterField
      label={label}
      value={value === undefined ? "" : String(value)}
      onChange={(next) => onChange(next === "" ? undefined : next === "true")}
    >
      <option value="">Todos</option>
      <option value="true">{yes}</option>
      <option value="false">{no}</option>
    </FilterField>
  );
}

interface ProductFiltersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: ProductFilters;
  onDraftChange: (filters: ProductFilters) => void;
  onApply: () => void;
  categories: Category[];
  taxonomyUnavailable: boolean;
  taxonomyError: boolean;
  onRetryTaxonomy: () => void;
}

export function ProductFiltersDialog({
  open,
  onOpenChange,
  draft,
  onDraftChange,
  onApply,
  categories,
  taxonomyUnavailable,
  taxonomyError,
  onRetryTaxonomy,
}: ProductFiltersDialogProps) {
  const selectedCategory = categories.find(
    ({ id }) => id === draft.category_id,
  );
  const lineGroups = selectedCategory ? [selectedCategory] : categories;
  const selectedLine =
    draft.line_id ??
    (draft.has_line === undefined ? "" : String(draft.has_line));
  const hasDraftValues = Object.values(draft).some(
    (value) => value !== undefined,
  );

  function changeField<K extends keyof ProductFilters>(
    field: K,
    value: ProductFilters[K],
  ) {
    onDraftChange({ ...draft, [field]: value });
  }

  return (
    <AdminActionDialog
      title="Filtrar produtos"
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
          disabled={!hasDraftValues}
          onClick={() => onDraftChange({})}
        >
          Limpar filtros
        </Button>
      }
    >
      <div className="space-y-5">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold">Catálogo</legend>
          <FilterField
            label="Categoria"
            value={draft.category_id ?? ""}
            disabled={taxonomyUnavailable}
            onChange={(categoryId) =>
              onDraftChange({
                ...draft,
                category_id: categoryId || undefined,
                line_id: undefined,
              })
            }
          >
            <option value="">Todas</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name.pt}
              </option>
            ))}
          </FilterField>
          <FilterField
            label="Linha de produto"
            value={selectedLine}
            disabled={taxonomyUnavailable}
            onChange={(line) =>
              onDraftChange({
                ...draft,
                line_id:
                  line && line !== "true" && line !== "false"
                    ? line
                    : undefined,
                has_line:
                  line === "true" || line === "false"
                    ? line === "true"
                    : undefined,
              })
            }
          >
            <option value="">Todas</option>
            <option value="true">Com linha</option>
            <option value="false">Sem linha</option>
            {lineGroups
              .filter(({ lines }) => lines.length > 0)
              .map((category) => (
                <optgroup key={category.id} label={category.name.pt}>
                  {category.lines.map((line) => (
                    <option key={line.line_id} value={line.line_id}>
                      {line.name.pt}
                    </option>
                  ))}
                </optgroup>
              ))}
          </FilterField>
          {taxonomyError && (
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <p className="text-sm text-muted-foreground">
                Não foi possível carregar categorias e linhas.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onRetryTaxonomy}
              >
                Tentar novamente
              </Button>
            </div>
          )}
          <BooleanFilter
            label="Situação comercial"
            value={draft.is_discontinued}
            onChange={(value) => changeField("is_discontinued", value)}
            yes="Descontinuado"
            no="Em linha"
          />
          <BooleanFilter
            label="Exportação"
            value={draft.is_export}
            onChange={(value) => changeField("is_export", value)}
          />
        </fieldset>
        <fieldset className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
          <legend className="pr-2 text-sm font-semibold">Publicação</legend>
          <FilterField
            label="Status de publicação"
            value={draft.status ?? "ALL"}
            onChange={(status) =>
              changeField(
                "status",
                status === "ALL"
                  ? undefined
                  : (status as ProductFilters["status"]),
              )
            }
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterField>
          <FilterField
            label="Idioma"
            value={draft.locale ?? ""}
            onChange={(locale) =>
              changeField(
                "locale",
                (locale || undefined) as ProductFilters["locale"],
              )
            }
          >
            <option value="">Todos</option>
            {Object.entries(LOCALE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterField>
          <BooleanFilter
            label="Destaque"
            value={draft.is_featured}
            onChange={(value) => changeField("is_featured", value)}
          />
          <BooleanFilter
            label="Destaque principal"
            value={draft.is_spotlight}
            onChange={(value) => changeField("is_spotlight", value)}
          />
        </fieldset>
        <FilterField
          label="Ordenar por"
          value={draft.sort ?? "updated"}
          onChange={(sort) =>
            changeField(
              "sort",
              sort === "updated" ? undefined : (sort as ProductFilters["sort"]),
            )
          }
        >
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterField>
      </div>
    </AdminActionDialog>
  );
}
