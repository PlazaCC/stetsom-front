import type { Category, GetApiProductsAdminParams } from "@/api/stetsom/model";

export type ProductFilters = Pick<
  GetApiProductsAdminParams,
  | "category_id"
  | "line_id"
  | "has_line"
  | "locale"
  | "status"
  | "is_discontinued"
  | "is_export"
  | "is_featured"
  | "is_spotlight"
  | "sort"
>;

export const STATUS_LABELS = {
  ALL: "Todas",
  PUBLISHED: "Publicado",
  DRAFT: "Rascunho",
  SCHEDULED: "Agendado",
} satisfies Record<NonNullable<ProductFilters["status"]>, string>;

export const LOCALE_LABELS = {
  pt: "Português",
  en: "Inglês",
  es: "Espanhol",
} satisfies Record<NonNullable<ProductFilters["locale"]>, string>;

export const SORT_LABELS = {
  updated: "Atualizados recentemente",
  newest: "Mais novos",
  oldest: "Mais antigos",
  name: "Nome (A–Z)",
} satisfies Record<NonNullable<ProductFilters["sort"]>, string>;

export function getProductFilterChips(
  filters: ProductFilters,
  categories: Category[],
) {
  const chips: { key: Exclude<keyof ProductFilters, "sort">; label: string }[] =
    [];
  if (filters.category_id) {
    const category = categories.find(({ id }) => id === filters.category_id);
    chips.push({ key: "category_id", label: category?.name.pt ?? "Categoria" });
  }
  if (filters.line_id) {
    const line = categories
      .flatMap(({ lines }) => lines)
      .find(({ line_id }) => line_id === filters.line_id);
    chips.push({ key: "line_id", label: line?.name.pt ?? "Linha de produto" });
  } else if (filters.has_line !== undefined) {
    chips.push({
      key: "has_line",
      label: filters.has_line ? "Com linha" : "Sem linha",
    });
  }
  if (filters.locale) {
    chips.push({ key: "locale", label: LOCALE_LABELS[filters.locale] });
  }
  if (filters.status && filters.status !== "ALL") {
    chips.push({ key: "status", label: STATUS_LABELS[filters.status] });
  }
  if (filters.is_discontinued !== undefined) {
    chips.push({
      key: "is_discontinued",
      label: filters.is_discontinued ? "Descontinuado" : "Em linha",
    });
  }
  if (filters.is_export !== undefined) {
    chips.push({
      key: "is_export",
      label: filters.is_export ? "Exportação" : "Sem exportação",
    });
  }
  if (filters.is_featured !== undefined) {
    chips.push({
      key: "is_featured",
      label: filters.is_featured ? "Em destaque" : "Sem destaque",
    });
  }
  if (filters.is_spotlight !== undefined) {
    chips.push({
      key: "is_spotlight",
      label: filters.is_spotlight
        ? "Com destaque principal"
        : "Sem destaque principal",
    });
  }
  return chips;
}

export function removeProductFilter(
  filters: ProductFilters,
  key: keyof ProductFilters,
): ProductFilters {
  if (key === "category_id") {
    return { ...filters, category_id: undefined, line_id: undefined };
  }
  return { ...filters, [key]: undefined };
}
