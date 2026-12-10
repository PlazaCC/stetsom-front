"use client";

import { AdminActionBar } from "@/app/admin/_components/crud/admin-action-bar";
import {
  AdminFilterBar,
  AdminFilterSearch,
  AdminFilterSelect,
} from "@/app/admin/_components/crud/admin-filter-bar";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import { AdminDrawer } from "@/app/admin/_components/crud/admin-drawer";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import {
  getGetApiMessagesQueryKey,
  getGetApiMessagesDepartmentSummaryQueryKey,
  patchApiMessagesId,
  useGetApiConfig,
  useGetApiMessages,
  useGetApiMessagesDepartmentSummary,
} from "@/api/stetsom";
import type { ContactMessage } from "@/api/stetsom/model";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Mail, RotateCw, Settings } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DepartmentRoutingModal } from "./department-routing-modal";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";

type Tab = "contatos" | "departamentos";

interface DeptRow {
  slug: string;
  label: string;
  total: number;
  unread: number;
}

interface MensagensContentProps {
  activeTab: Tab;
}

const PAGE_SIZE = 20;

export function MensagensContent({ activeTab }: MensagensContentProps) {
  const timeZone = useAdminTimeZone();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [readFilter, setReadFilter] = useState("");
  const [departmentActivityFilter, setDepartmentActivityFilter] = useState("");
  const messagesQuery = useGetApiMessages(
    {
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      search: search.trim() || undefined,
      department:
        activeTab === "contatos" ? departmentFilter || undefined : undefined,
      is_read:
        activeTab === "contatos" && readFilter
          ? readFilter === "read"
          : undefined,
    },
    { query: { enabled: activeTab === "contatos" } },
  );
  if (
    activeTab === "contatos" &&
    messagesQuery.data !== undefined &&
    !messagesQuery.isPlaceholderData
  ) {
    const lastPage = Math.max(
      1,
      Math.ceil(messagesQuery.data.total / PAGE_SIZE),
    );
    if (page > lastPage) setPage(lastPage);
  }
  const departmentSummaryQuery = useGetApiMessagesDepartmentSummary();
  const configQuery = useGetApiConfig();
  const [localOverrides, setLocalOverrides] = useState<
    Record<string, Partial<ContactMessage>>
  >({});
  const [selected, setSelected] = useState<ContactMessage | undefined>();
  const [routingOpen, setRoutingOpen] = useState(false);

  const markReadMutation = useMutation({
    mutationFn: (id: string) => patchApiMessagesId(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: getGetApiMessagesQueryKey(),
      });
      void queryClient.invalidateQueries({
        queryKey: getGetApiMessagesDepartmentSummaryQueryKey(),
      });
    },
  });

  const messages: ContactMessage[] = (messagesQuery.data?.items ?? []).map(
    (m) => ({
      ...m,
      ...localOverrides[m.id],
    }),
  );

  const configuredDepts = configQuery.data?.contact_departments ?? [];

  function departmentLabel(slug: string): string {
    const match = configuredDepts.find((d) => d.slug === slug);
    return match?.label.pt ?? slug;
  }

  function markAsRead(id: string) {
    setLocalOverrides((prev) => ({
      ...prev,
      [id]: { ...prev[id], is_read: true },
    }));
    markReadMutation.mutate(id, {
      onError: () => {
        setLocalOverrides((prev) => ({
          ...prev,
          [id]: { ...prev[id], is_read: false },
        }));
      },
    });
  }

  function handleOpen(message: ContactMessage) {
    setSelected(message);
    if (!message.is_read) markAsRead(message.id);
  }

  const summaries = new Map(
    (departmentSummaryQuery.data ?? []).map((item) => [item.department, item]),
  );
  const departmentRows: DeptRow[] = [
    ...configuredDepts.map((department) => {
      const counts = summaries.get(department.slug);
      return {
        slug: department.slug,
        label: department.label.pt,
        total: counts?.total ?? 0,
        unread: counts?.unread ?? 0,
      };
    }),
    ...(departmentSummaryQuery.data ?? [])
      .filter(
        (item) => !configuredDepts.some(({ slug }) => slug === item.department),
      )
      .map((item) => ({
        slug: item.department,
        label: departmentLabel(item.department),
        total: item.total,
        unread: item.unread,
      })),
  ];
  const deptRows = departmentRows.filter((department) => {
    const matchesSearch = department.label
      .toLocaleLowerCase("pt-BR")
      .includes(search.trim().toLocaleLowerCase("pt-BR"));
    const matchesActivity =
      departmentActivityFilter === "unread"
        ? department.unread > 0
        : departmentActivityFilter === "messages"
          ? department.total > 0
          : departmentActivityFilter === "empty"
            ? department.total === 0
            : true;
    return matchesSearch && matchesActivity;
  });
  const unread = (departmentSummaryQuery.data ?? []).reduce(
    (total, item) => total + item.unread,
    0,
  );

  const contactColumns: AdminTableColumn<ContactMessage>[] = [
    {
      key: "status",
      header: "",
      className: "w-2",
      render: (m) =>
        !m.is_read ? (
          <span className="block size-2 rounded-full bg-primary" />
        ) : null,
    },
    {
      key: "name",
      header: "Nome",
      render: (m) => (
        <div>
          <p className="font-medium text-foreground">{m.name}</p>
          <p className="text-xs text-muted-foreground">{m.email}</p>
        </div>
      ),
    },
    {
      key: "created_at",
      header: "Data do contato",
      render: (m) => (
        <span className="text-xs text-muted-foreground">
          {formatAdminInstant(m.created_at, timeZone, {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "department",
      header: "Setor responsável",
      render: (m) => (
        <StatusBadge
          status={m.department}
          label={departmentLabel(m.department)}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (m) => (
        <AdminRowActions>
          <AdminRowAction onClick={() => handleOpen(m)}>
            Ver mensagem
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  const deptColumns: AdminTableColumn<DeptRow>[] = [
    {
      key: "label",
      header: "Departamento",
      render: (d) => (
        <span className="font-medium text-foreground">{d.label}</span>
      ),
    },
    {
      key: "total",
      header: "Mensagens recebidas",
      render: (d) => <span className="text-muted-foreground">{d.total}</span>,
    },
    {
      key: "unread",
      header: "Não lidas",
      render: (d) =>
        d.unread > 0 ? (
          <span className="font-semibold text-primary">{d.unread}</span>
        ) : (
          <span className="text-muted-foreground">0</span>
        ),
    },
  ];

  const settingsAction = (
    <AdminActionBar className="w-full sm:w-auto">
      <Button
        type="button"
        size="md"
        disabled={configQuery.isPending || configQuery.isFetching}
        onClick={async () => {
          if (configQuery.data || (await configQuery.refetch()).isSuccess) {
            setRoutingOpen(true);
          }
        }}
        className="w-full sm:w-auto"
      >
        <Settings className="size-4" />
        {configQuery.isPending || configQuery.isFetching
          ? "Carregando encaminhamento..."
          : "Configurar encaminhamento"}
      </Button>
      {configQuery.isError && (
        <span className="text-sm text-destructive" role="alert">
          Não foi possível carregar os departamentos. Tente novamente.
        </span>
      )}
    </AdminActionBar>
  );

  return (
    <>
      <AdminPageLayout>
        {activeTab === "contatos" ? (
          <AdminDataTable
            columns={contactColumns}
            data={messages}
            isLoading={messagesQuery.isLoading}
            error={
              messagesQuery.isError && !messagesQuery.data ? (
                <div className="space-y-3">
                  <p>Não foi possível carregar as mensagens.</p>
                  <Button
                    variant="outline"
                    onClick={() => void messagesQuery.refetch()}
                  >
                    <RotateCw className="size-4" /> Tentar novamente
                  </Button>
                </div>
              ) : undefined
            }
            keyExtractor={(m) => m.id}
            emptyTitle="Nenhuma mensagem"
            emptyDescription="Tudo certo por aqui. Novos contatos enviados pelo site aparecerão nesta lista."
            emptyIcon={Mail}
            action={settingsAction}
            toolbar={
              <AdminFilterBar className="items-stretch">
                <AdminFilterSearch
                  value={search}
                  maxLength={120}
                  onChange={(value) => {
                    setSearch(value);
                    setPage(1);
                  }}
                  placeholder="Buscar mensagens"
                />
                <AdminFilterSelect
                  aria-label="Filtrar por departamento"
                  value={departmentFilter}
                  onChange={(event) => {
                    setDepartmentFilter(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Todos os departamentos</option>
                  {[
                    ...new Map([
                      ...configuredDepts.map(
                        ({ slug, label }) => [slug, label.pt] as const,
                      ),
                      ...(departmentSummaryQuery.data ?? []).map(
                        (item) =>
                          [
                            item.department,
                            departmentLabel(item.department),
                          ] as const,
                      ),
                    ]),
                  ].map(([slug, label]) => (
                    <option key={slug} value={slug}>
                      {label}
                    </option>
                  ))}
                </AdminFilterSelect>
                <AdminFilterSelect
                  aria-label="Filtrar por leitura"
                  value={readFilter}
                  onChange={(event) => {
                    setReadFilter(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Todas as mensagens</option>
                  <option value="unread">Não lidas</option>
                  <option value="read">Lidas</option>
                </AdminFilterSelect>
                <span className="self-center text-xs text-muted-foreground">
                  {messagesQuery.data?.total ?? 0} resultados
                  {unread > 0 ? ` · ${unread} não lidas` : ""}
                </span>
              </AdminFilterBar>
            }
            pagination={{
              page,
              pageSize: PAGE_SIZE,
              total: messagesQuery.data?.total ?? 0,
              onPageChange: setPage,
            }}
          />
        ) : (
          <AdminDataTable
            columns={deptColumns}
            data={deptRows}
            isLoading={
              departmentSummaryQuery.isLoading || configQuery.isLoading
            }
            error={
              departmentSummaryQuery.isError && !departmentSummaryQuery.data ? (
                <div className="space-y-3">
                  <p>Não foi possível carregar os departamentos.</p>
                  <Button
                    variant="outline"
                    onClick={() => void departmentSummaryQuery.refetch()}
                  >
                    <RotateCw className="size-4" /> Tentar novamente
                  </Button>
                </div>
              ) : undefined
            }
            keyExtractor={(d) => d.slug}
            emptyTitle={
              departmentRows.length
                ? "Nenhum departamento encontrado"
                : "Nenhum departamento configurado"
            }
            emptyDescription={
              departmentRows.length
                ? "Revise a busca ou os filtros aplicados."
                : "Organize o encaminhamento das mensagens por departamento."
            }
            emptyIcon={Building2}
            emptyAction={departmentRows.length ? undefined : settingsAction}
            action={settingsAction}
            toolbar={
              <AdminFilterBar>
                <AdminFilterSearch
                  value={search}
                  maxLength={120}
                  onChange={(value) => setSearch(value)}
                  placeholder="Buscar departamentos"
                />
                <AdminFilterSelect
                  aria-label="Filtrar departamentos por atividade"
                  value={departmentActivityFilter}
                  onChange={(event) =>
                    setDepartmentActivityFilter(event.target.value)
                  }
                >
                  <option value="">Todos os departamentos</option>
                  <option value="messages">Com mensagens</option>
                  <option value="unread">Com mensagens não lidas</option>
                  <option value="empty">Sem mensagens</option>
                </AdminFilterSelect>
              </AdminFilterBar>
            }
          />
        )}
      </AdminPageLayout>

      <AdminDrawer
        open={!!selected}
        onClose={() => setSelected(undefined)}
        title="Mensagem"
      >
        {selected && (
          <div className="space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Nome</p>
              <p className="text-sm font-semibold text-foreground">
                {selected.name}
              </p>
              <p className="text-xs text-muted-foreground">{selected.email}</p>
              {selected.phone && (
                <p className="text-xs text-muted-foreground">
                  {selected.phone}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Setor responsável
              </p>
              <p className="text-sm font-medium text-foreground">
                {departmentLabel(selected.department)}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Assunto
              </p>
              <p className="text-sm font-semibold text-foreground">
                {selected.subject}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Data do contato
              </p>
              <p className="text-xs text-foreground">
                {formatAdminInstant(selected.created_at, timeZone)}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Mensagem
              </p>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                {selected.message}
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <a
                href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject)}`}
                className="flex-1 rounded-md bg-foreground py-2 text-center text-sm font-semibold text-background transition-opacity hover:opacity-80"
              >
                Responder por e-mail
              </a>
            </div>
          </div>
        )}
      </AdminDrawer>

      {routingOpen && (
        <DepartmentRoutingModal
          onClose={() => setRoutingOpen(false)}
          initialDepartments={configQuery.data?.contact_departments ?? []}
        />
      )}
    </>
  );
}
