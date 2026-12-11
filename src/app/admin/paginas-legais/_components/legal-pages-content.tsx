"use client";
import { adminHref } from "@/lib/admin-url";

import {
  AdminFilterBar,
  AdminFilterSearch,
  AdminFilterSelect,
} from "@/app/admin/_components/crud/admin-filter-bar";
import { AdminPrimaryActionLink } from "@/app/admin/_components/crud/admin-primary-action-link";
import {
  getGetApiLegalPagesQueryKey,
  patchApiLegalPagesId,
  useGetApiLegalPages,
} from "@/api/stetsom";
import type { LegalPage } from "@/api/stetsom/model";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import { AdminStatusToggle } from "@/app/admin/_components/crud/admin-status-toggle";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import { LocaleFlag, type FlagLocale } from "@/components/ui/flag-icons";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { firstTranslation } from "./legal-page-label";

const PAGE_SIZE = 10;
const LOCALE_LABELS = {
  pt: "Português",
  en: "Inglês",
  es: "Espanhol",
} as const;
const FLAG_LOCALES: Record<LegalPage["available_locales"][number], FlagLocale> =
  {
    pt: "pt-BR",
    en: "en",
    es: "es",
  };

export function LegalPagesContent() {
  const queryClient = useQueryClient();
  const adminToast = useAdminToast();
  const listQuery = useGetApiLegalPages();
  const pages = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [kind, setKind] = useState("ALL");
  const [page, setPage] = useState(1);
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getGetApiLegalPagesQueryKey() });
  const filtered = useMemo(
    () =>
      pages.filter((item) => {
        const q = search.trim().toLocaleLowerCase();
        const matchesText =
          !q ||
          [
            item.title.pt,
            item.title.en,
            item.title.es,
            item.slug.pt,
            item.slug.en,
            item.slug.es,
            item.url,
          ].some((v) => v?.toLocaleLowerCase().includes(q));
        return (
          matchesText &&
          (kind === "ALL" || item.kind === kind) &&
          (status === "ALL" ||
            (status === "PUBLISHED" ? item.published : !item.published))
        );
      }),
    [pages, search, status, kind],
  );
  const hasFilters = Boolean(
    search.trim() || status !== "ALL" || kind !== "ALL",
  );
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const publishMutation = useMutation({
    mutationFn: ({ id, published }: { id: string; published: boolean }) =>
      patchApiLegalPagesId(id, { published }),
    onSuccess: async () => {
      await invalidate();
      toast.success("Status atualizado");
    },
    onError: (error) =>
      adminToast.apiError(error, "Não foi possível atualizar o status."),
  });
  const columns: AdminTableColumn<LegalPage>[] = [
    {
      key: "title",
      header: "Nome",
      render: (item) => (
        <div>
          <p className="font-medium">
            {firstTranslation(item.title) || item.url}
          </p>
          <p className="max-w-md truncate text-xs text-muted-foreground">
            {item.kind === "LINK"
              ? item.url
              : `/${firstTranslation(item.slug)}`}
          </p>
        </div>
      ),
    },
    {
      key: "kind",
      header: "Tipo",
      render: (item) => (
        <span className="text-muted-foreground">
          {item.kind === "LINK" ? "Link direto" : "Página legal"}
        </span>
      ),
    },
    {
      key: "locales",
      header: "Idiomas disponíveis",
      render: (item) => {
        const locales = item.available_locales;
        return locales.length > 0 ? (
          <div className="flex items-center gap-2">
            {locales.map((locale) => (
              <span
                key={locale}
                role="img"
                aria-label={LOCALE_LABELS[locale]}
                title={LOCALE_LABELS[locale]}
                className="inline-flex size-6 items-center justify-center rounded-full border border-border bg-card"
              >
                <LocaleFlag locale={FLAG_LOCALES[locale]} />
              </span>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
    },
    {
      key: "published",
      header: "Status",
      render: (item) => (
        <div className="flex items-center gap-2">
          <AdminStatusToggle
            active={item.published}
            ariaLabel={
              (item.published ? "Despublicar " : "Publicar ") +
              (firstTranslation(item.title) || "item do rodapé")
            }
            isPending={publishMutation.isPending}
            onToggle={() =>
              publishMutation.mutate({
                id: item.id,
                published: !item.published,
              })
            }
          />
          <StatusBadge
            status={item.published ? "PUBLISHED" : "DRAFT"}
            tooltip={
              item.published
                ? "Visível no rodapé público"
                : "Não aparece no rodapé público"
            }
          />
        </div>
      ),
    },
    {
      key: "actions",
      header: "Ações",
      headerClassName: "text-right",
      className: "w-28 text-right",
      render: (item) => (
        <AdminRowActions>
          <AdminRowAction href={adminHref(`/admin/paginas-legais/${item.id}`)}>
            Editar
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  return (
    <AdminPageLayout>
      <AdminDataTable
        columns={columns}
        data={visible}
        keyExtractor={(item) => item.id}
        isLoading={listQuery.isLoading}
        error={
          listQuery.isError
            ? "Não foi possível carregar páginas legais."
            : undefined
        }
        emptyTitle={
          hasFilters ? "Nenhum resultado encontrado" : "Nenhum item cadastrado"
        }
        emptyDescription={
          hasFilters
            ? "Ajuste a busca ou o filtro."
            : "Crie páginas legais para exibir no rodapé ou adicione links externos."
        }
        emptyIcon={FileText}
        toolbar={
          <AdminFilterBar>
            <AdminFilterSearch
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Buscar páginas e links..."
            />
            <AdminFilterSelect
              aria-label="Filtrar por status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Todos os status</option>
              <option value="PUBLISHED">Publicados</option>
              <option value="DRAFT">Rascunhos</option>
            </AdminFilterSelect>
            <AdminFilterSelect
              aria-label="Filtrar por tipo"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Todos os tipos</option>
              <option value="PAGE">Páginas legais</option>
              <option value="LINK">Links diretos</option>
            </AdminFilterSelect>
          </AdminFilterBar>
        }
        action={
          <AdminPrimaryActionLink
            href={adminHref("/admin/paginas-legais/novo")}
          >
            <Plus className="size-4" />
            Nova página legal
          </AdminPrimaryActionLink>
        }
        pagination={{
          page,
          pageSize: PAGE_SIZE,
          total: filtered.length,
          onPageChange: setPage,
        }}
      />
    </AdminPageLayout>
  );
}
