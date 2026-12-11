"use client";

import {
  AdminFilterBar,
  AdminFilterSelect,
} from "@/app/admin/_components/crud/admin-filter-bar";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminEmptyState } from "@/app/admin/_components/crud/admin-empty-state";
import { AdminPagination } from "@/app/admin/_components/crud/admin-pagination";
import {
  FilterChips,
  type FilterChip,
} from "@/app/admin/_components/crud/filter-chips";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import { ActivityIcon } from "@/app/admin/_components/activity-icon";
import { useGetApiAudit } from "@/api/stetsom";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";
import { History, RotateCw } from "lucide-react";
import { useState } from "react";

// SSOT: must match the 13 entity keys from docs/frontend-contracts.md (AuditEntity type)
const ENTITY_LABELS: Record<string, string> = {
  products: "Produtos",
  banners: "Banners",
  pages: "Páginas",
  categories: "Categorias",
  templates: "Templates",
  attributes: "Atributos",
  users: "Usuários",
  library: "Biblioteca",
  "legal-pages": "Páginas legais",
  "partner-locations": "Parceiros",
  messages: "Mensagens",
  config: "Configurações",
  auth: "Autenticação",
};

const ENTITY_OPTIONS = Object.keys(ENTITY_LABELS);

const PAGE_SIZE = 20;

export default function AdminHistoricoPage() {
  const timeZone = useAdminTimeZone();
  const [entity, setEntity] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const audit = useGetApiAudit({
    entity: entity ?? undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  const entries = audit.data?.items ?? [];

  const chips: FilterChip[] = entity
    ? [{ key: "entity", label: ENTITY_LABELS[entity] ?? entity }]
    : [];

  return (
    <AdminPageLayout>
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AdminFilterBar
            summary={
              <FilterChips
                chips={chips}
                onRemove={() => {
                  setEntity(null);
                  setPage(1);
                }}
              />
            }
          >
            <AdminFilterSelect
              aria-label="Filtrar por entidade"
              value={entity ?? ""}
              onChange={(event) => {
                setEntity(event.target.value || null);
                setPage(1);
              }}
            >
              <option value="">Todas as entidades</option>
              {ENTITY_OPTIONS.map((item) => (
                <option key={item} value={item}>
                  {ENTITY_LABELS[item]}
                </option>
              ))}
            </AdminFilterSelect>
            {audit.data && (
              <span className="text-xs text-muted-foreground">
                {audit.data.total} entradas
              </span>
            )}
          </AdminFilterBar>
        </div>
        {audit.isError && !audit.data && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-card p-4"
          >
            <div>
              <h2 className="font-medium">
                Não foi possível carregar o histórico
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Tente novamente para consultar as alterações recentes.
              </p>
            </div>
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
              onClick={() => void audit.refetch()}
            >
              <RotateCw aria-hidden="true" className="size-4" />
              Tentar novamente
            </button>
          </div>
        )}
        {audit.isLoading ? (
          <div className="space-y-3" aria-label="Carregando histórico">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-xl border bg-card"
              />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border bg-card">
            <AdminEmptyState
              title={
                entity
                  ? "Nenhuma alteração encontrada para esta entidade"
                  : "Nenhuma entrada registrada"
              }
              description={
                entity
                  ? "Remova o filtro para visualizar alterações de outras entidades."
                  : "As próximas alterações realizadas no CMS aparecerão aqui."
              }
              icon={History}
            />
          </div>
        ) : (
          <ol
            className="divide-y overflow-hidden rounded-xl border bg-card"
            aria-label="Alterações recentes"
          >
            {entries.map((entry) => (
              <li key={entry.id} className="flex gap-3 p-4 sm:gap-4 sm:p-5">
                <ActivityIcon action={entry.action} className="size-10" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StatusBadge status={entry.action} />
                    <p className="min-w-0 flex-1 text-sm font-medium text-foreground">
                      {entry.action_sentence}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted font-semibold text-foreground">
                        {entry.user_avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={entry.user_avatar}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          entry.user_name.charAt(0).toUpperCase()
                        )}
                      </span>
                      <span>{entry.user_name}</span>
                    </span>
                    <time dateTime={entry.created_at}>
                      {formatAdminInstant(entry.created_at, timeZone, {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
        {audit.data && (
          <AdminPagination
            page={page}
            pageSize={PAGE_SIZE}
            total={audit.data.total}
            onPageChange={setPage}
          />
        )}
      </div>
    </AdminPageLayout>
  );
}
