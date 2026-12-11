"use client";
import { adminHref } from "@/lib/admin-url";

import {
  AdminFilterBar,
  AdminFilterSearch,
  AdminFilterSelect,
  AdminFilterTrigger,
} from "@/app/admin/_components/crud/admin-filter-bar";
import { AdminPrimaryActionLink } from "@/app/admin/_components/crud/admin-primary-action-link";
import Link from "next/link";
import { ExternalLink, PackageOpen, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AdminActionBar } from "@/app/admin/_components/crud/admin-action-bar";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import { FilterChips } from "@/app/admin/_components/crud/filter-chips";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";

import {
  useGetApiCategoriesAdmin,
  useGetApiProductsAdmin,
} from "@/api/stetsom";
import type { CmsProductRow } from "@/api/stetsom/model";

import { BrFlag, EsFlag, UsFlag } from "@/components/ui/flag-icons";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";
import { cn } from "@/lib/utils";

import {
  getProductFilterChips,
  removeProductFilter,
  STATUS_LABELS,
  type ProductFilters,
} from "./product-filters";
import { ProductFiltersDialog } from "./product-filters-dialog";

function localeActive(
  languages: string[],
  locale: "pt" | "en" | "es",
): boolean {
  if (locale === "pt")
    return languages.includes("pt") || languages.includes("pt-BR");
  return languages.includes(locale);
}

function LocaleFlags({ languages }: { languages: string[] }) {
  const flags = [
    { locale: "pt" as const, Flag: BrFlag },
    { locale: "en" as const, Flag: UsFlag },
    { locale: "es" as const, Flag: EsFlag },
  ];
  return (
    <span className="flex items-center gap-1.5">
      {flags.map(({ locale, Flag }) => (
        <span
          key={locale}
          title={locale}
          className={cn(
            "transition-opacity",
            localeActive(languages, locale) ? "opacity-100" : "opacity-25",
          )}
        >
          <Flag />
        </span>
      ))}
    </span>
  );
}

export default function AdminProdutos() {
  const timeZone = useAdminTimeZone();
  const [inputValue, setInputValue] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ProductFilters>({});
  const [draft, setDraft] = useState<ProductFilters>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    const t = setTimeout(() => setQuery(inputValue.trim()), 300);
    return () => clearTimeout(t);
  }, [inputValue]);

  const cmsProducts = useGetApiProductsAdmin({
    ...filters,
    q: query || undefined,
    page,
    pageSize,
  });
  const categoryQuery = useGetApiCategoriesAdmin();
  const categories = categoryQuery.data ?? [];

  const rows = useMemo<CmsProductRow[]>(
    () => cmsProducts.data?.items ?? [],
    [cmsProducts.data?.items],
  );

  const chips = getProductFilterChips(filters, categories);
  const activeFilterCount = chips.length;

  function applyFilters(next: ProductFilters) {
    setFilters(next);
    setPage(1);
  }

  const columns: AdminTableColumn<CmsProductRow>[] = [
    {
      key: "name",
      header: "Produto",
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
            {row.thumbnail_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.thumbnail_url}
                alt={row.name}
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : null}
          </div>
          <div>
            <Link
              href={adminHref(`/admin/produtos/${row.id}`)}
              className="font-medium text-foreground hover:underline"
            >
              {row.name}
            </Link>
            {row.line && (
              <p className="text-xs text-muted-foreground">{row.line}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Categoria",
      render: (row) => (
        <span className="text-sm text-foreground">{row.category}</span>
      ),
    },
    {
      key: "languages",
      header: "Idiomas",
      render: (row) => <LocaleFlags languages={row.languages} />,
    },
    {
      key: "is_discontinued",
      header: "Situação",
      render: (row) => (
        <span className="text-sm font-medium text-foreground">
          {row.is_discontinued ? "Descontinuado" : "Em linha"}
        </span>
      ),
    },
    {
      key: "is_export",
      header: "Exportação",
      render: (row) => (
        <span className="text-sm font-medium text-foreground">
          {row.is_export ? "Sim" : "Não"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Publicação",
      render: (row) => (
        <StatusBadge
          status={row.status}
          tooltip={
            row.status === "SCHEDULED" && row.launch_date
              ? `Agendado para ${formatAdminInstant(row.launch_date, timeZone)}`
              : undefined
          }
        />
      ),
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (row) => (
        <AdminRowActions>
          {row.status === "PUBLISHED" && (
            <AdminRowAction href={`/produto/${row.slug}`} target="_blank">
              <span className="inline-flex items-center gap-1">
                <ExternalLink className="size-3" />
                Ver
              </span>
            </AdminRowAction>
          )}
          <AdminRowAction href={adminHref(`/admin/produtos/${row.id}`)}>
            Editar
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  const createProductAction = (
    <AdminPrimaryActionLink href={adminHref("/admin/produtos/novo")}>
      <Plus className="size-4" />
      Cadastrar produto
    </AdminPrimaryActionLink>
  );
  const hasActiveFilters = Boolean(query || activeFilterCount);

  if (cmsProducts.isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-4 py-4 text-center lg:px-11.75 lg:py-7.25">
        <p className="text-sm font-medium text-destructive">
          Sessão expirada ou sem permissão.
        </p>
        <Link
          href={adminHref("/admin/login")}
          className="text-sm text-primary underline underline-offset-4"
        >
          Fazer login novamente
        </Link>
      </div>
    );
  }

  return (
    <AdminPageLayout>
      <AdminDataTable
        columns={columns}
        data={rows}
        isLoading={cmsProducts.isLoading}
        keyExtractor={(row) => row.id}
        emptyTitle={
          hasActiveFilters
            ? "Nenhum produto corresponde aos filtros"
            : "Nenhum produto cadastrado"
        }
        emptyDescription={
          hasActiveFilters
            ? "Ajuste a busca ou os filtros para encontrar produtos."
            : "Cadastre o primeiro produto para começar a montar o catálogo."
        }
        emptyIcon={PackageOpen}
        emptyAction={hasActiveFilters ? undefined : createProductAction}
        action={
          <AdminActionBar>
            <button
              type="button"
              disabled
              className="rounded-md border border-border px-3 py-2 text-sm font-medium text-muted-foreground"
              title="Em breve"
            >
              Importar planilha
            </button>
            {createProductAction}
          </AdminActionBar>
        }
        toolbar={
          <AdminFilterBar
            summary={
              <FilterChips
                chips={chips}
                onRemove={(key) => {
                  const chip = chips.find((item) => item.key === key);
                  if (chip)
                    applyFilters(removeProductFilter(filters, chip.key));
                }}
              />
            }
          >
            <AdminFilterTrigger
              count={activeFilterCount}
              open={filterOpen}
              onOpen={() => {
                setDraft(filters);
                setFilterOpen(true);
              }}
            />
            <AdminFilterSearch
              value={inputValue}
              onChange={(value) => {
                setInputValue(value);
                setPage(1);
              }}
              placeholder="Procurar"
            />
            <AdminFilterSelect
              aria-label="Categoria"
              value={filters.category_id ?? ""}
              disabled={!categoryQuery.data}
              onChange={(event) =>
                applyFilters({
                  ...filters,
                  category_id: event.target.value || undefined,
                  line_id: undefined,
                })
              }
            >
              <option value="">Todas as categorias</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name.pt}
                </option>
              ))}
            </AdminFilterSelect>
            <AdminFilterSelect
              aria-label="Status de publicação"
              value={filters.status ?? "ALL"}
              onChange={(event) =>
                applyFilters({
                  ...filters,
                  status:
                    event.target.value === "ALL"
                      ? undefined
                      : (event.target.value as ProductFilters["status"]),
                })
              }
            >
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {value === "ALL" ? "Todos os status" : label}
                </option>
              ))}
            </AdminFilterSelect>
          </AdminFilterBar>
        }
        pagination={
          cmsProducts.data
            ? {
                page,
                pageSize,
                total: cmsProducts.data.total,
                onPageChange: setPage,
              }
            : undefined
        }
      />
      <ProductFiltersDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        draft={draft}
        onDraftChange={setDraft}
        onApply={() => {
          applyFilters(draft);
          setFilterOpen(false);
        }}
        categories={categories}
        taxonomyUnavailable={!categoryQuery.data}
        taxonomyError={categoryQuery.isError}
        onRetryTaxonomy={() => void categoryQuery.refetch()}
      />
    </AdminPageLayout>
  );
}
