"use client";

import {
  AdminFilterBar,
  AdminFilterSelect,
} from "@/app/admin/_components/crud/admin-filter-bar";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  FilterChips,
  type FilterChip,
} from "@/app/admin/_components/crud/filter-chips";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import { useGetApiAudit } from "@/api/stetsom";
import type { AuditEntry } from "@/api/stetsom/model";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";
import { History } from "lucide-react";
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

function makeColumns(timeZone: string): AdminTableColumn<AuditEntry>[] {
  return [
    {
      key: "user_name",
      header: "Usuário",
      render: (e) => (
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xs font-semibold text-foreground">
            {e.user_avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={e.user_avatar}
                alt={e.user_name}
                className="h-full w-full object-cover"
              />
            ) : (
              e.user_name.charAt(0).toUpperCase()
            )}
          </div>
          <span className="text-sm font-medium text-foreground">
            {e.user_name}
          </span>
        </div>
      ),
    },
    {
      key: "action",
      header: "Ação",
      render: (e) => <StatusBadge status={e.action} />,
    },
    {
      key: "action_sentence",
      header: "Detalhe",
      render: (e) => (
        <span className="text-sm text-foreground">{e.action_sentence}</span>
      ),
    },
    {
      key: "created_at",
      header: "Data",
      render: (e) => (
        <span className="text-xs text-muted-foreground">
          {formatAdminInstant(e.created_at, timeZone, {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
    },
  ];
}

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
      <AdminDataTable
        columns={makeColumns(timeZone)}
        data={entries}
        isLoading={audit.isLoading}
        keyExtractor={(e) => e.id}
        emptyTitle={
          entity
            ? "Nenhuma alteração encontrada para esta entidade"
            : "Nenhuma entrada registrada"
        }
        emptyDescription={
          entity
            ? "Remova o filtro para visualizar alterações de outras entidades."
            : "As próximas alterações realizadas no CMS aparecerão aqui."
        }
        emptyIcon={History}
        toolbar={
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
        }
        pagination={
          audit.data
            ? {
                page,
                pageSize: PAGE_SIZE,
                total: audit.data.total,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </AdminPageLayout>
  );
}
