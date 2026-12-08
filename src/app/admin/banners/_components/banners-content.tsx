"use client";

import { AdminActionBar } from "@/app/admin/_components/crud/admin-action-bar";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminStatusToggle } from "@/app/admin/_components/crud/admin-status-toggle";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import { LocaleFlagsCell } from "@/app/admin/_components/crud/localized-table-cells";
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import type { Banner, GetApiBannersParams } from "@/api/stetsom/model";
import {
  getGetApiBannersQueryKey,
  patchApiBannersId,
  patchApiBannersIdPosition,
  useGetApiBanners,
  useGetApiAuthMe,
} from "@/api/stetsom";
import type { PatchApiBannersIdBodyStatus } from "@/api/stetsom/model";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { AdminSearchInput } from "@/app/admin/_components/crud/admin-search-input";
import {
  FilterChips,
  type FilterChip,
} from "@/app/admin/_components/crud/filter-chips";
import { formatDateRange } from "./banner-form";
import { getEffectiveBannerStatus } from "@/lib/banner-availability";

const EMPTY_BANNERS: Banner[] = [];

export function BannersContent() {
  const queryClient = useQueryClient();
  const toast = useAdminToast();
  const profile = useGetApiAuthMe();
  const timeZone = profile.data?.time_zone ?? "America/Sao_Paulo";
  const [inputValue, setInputValue] = useState("");
  const [search, setSearch] = useState("");
  const [locale, setLocale] = useState<GetApiBannersParams["locale"]>();
  const [status, setStatus] = useState<GetApiBannersParams["status"]>();
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(inputValue.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [inputValue]);

  const { data, isLoading, isError } = useGetApiBanners({
    limit: 200,
    locale,
    status,
    q: search || undefined,
  });
  const banners = data?.items ?? EMPTY_BANNERS;
  const now = new Date();
  const hasFilters = Boolean(locale || status || inputValue || search);
  const chips: FilterChip[] = [
    ...(locale
      ? [
          {
            key: "locale",
            label: `Idioma: ${
              locale === "pt"
                ? "Português"
                : locale === "en"
                  ? "Inglês"
                  : "Espanhol"
            }`,
          },
        ]
      : []),
    ...(status
      ? [
          {
            key: "status",
            label: `Status: ${
              status === "ACTIVE"
                ? "Ativo"
                : status === "INACTIVE"
                  ? "Inativo"
                  : "Agendado"
            }`,
          },
        ]
      : []),
    ...(search ? [{ key: "search", label: `Busca: ${search}` }] : []),
  ];
  const repositionBanner = useMutation({
    mutationFn: ({ id, position }: { id: string; position: number }) =>
      patchApiBannersIdPosition(id, { position }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: getGetApiBannersQueryKey() }),
    onError: (error) =>
      toast.apiError(error, "Não foi possível reordenar os banners"),
  });

  const selectClass =
    "h-9 min-w-0 rounded-md border border-input bg-background px-2 text-sm";
  const toolbar = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <AdminSearchInput
          value={inputValue}
          onChange={setInputValue}
          placeholder="Procurar"
          className="max-w-72 min-w-0 flex-1"
        />
        <select
          aria-label="Idioma"
          className={selectClass}
          value={locale ?? ""}
          disabled={repositionBanner.isPending}
          onChange={(event) =>
            setLocale(
              (event.target.value ||
                undefined) as GetApiBannersParams["locale"],
            )
          }
        >
          <option value="">Todos os idiomas</option>
          <option value="pt">Português</option>
          <option value="en">Inglês</option>
          <option value="es">Espanhol</option>
        </select>
        <select
          aria-label="Status"
          className={selectClass}
          value={status ?? ""}
          disabled={repositionBanner.isPending}
          onChange={(event) =>
            setStatus(
              (event.target.value ||
                undefined) as GetApiBannersParams["status"],
            )
          }
        >
          <option value="">Todos os status</option>
          <option value="ACTIVE">Ativo</option>
          <option value="INACTIVE">Inativo</option>
          <option value="SCHEDULED">Agendado</option>
        </select>
      </div>
      <FilterChips
        chips={chips}
        onRemove={(key) => {
          if (key === "locale") setLocale(undefined);
          if (key === "status") setStatus(undefined);
          if (key === "search") {
            setInputValue("");
            setSearch("");
          }
        }}
      />
    </div>
  );

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetApiBannersQueryKey() });
  }

  const updateBanner = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: { status: PatchApiBannersIdBodyStatus };
    }) => patchApiBannersId(id, body),
    onSuccess: invalidate,
    onError: (error) =>
      toast.apiError(error, "Não foi possível alterar o status do banner"),
  });

  // The API already lists banners by `order`, the same sequence the home hero uses.
  const columns: AdminTableColumn<Banner>[] = [
    {
      key: "order",
      header: "Posição",
      className: "w-16",
      render: (_banner, index) => (
        <span className="text-sm text-muted-foreground tabular-nums">
          {index + 1}
        </span>
      ),
    },
    {
      key: "preview",
      header: "Preview",
      className: "w-20",
      render: (banner) => (
        <div className="flex h-10 w-16 items-center justify-center overflow-hidden rounded-md bg-muted">
          {banner.desktop_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={banner.desktop_image_url}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <ImageIcon className="size-4 text-muted-foreground/40" />
          )}
        </div>
      ),
    },
    {
      key: "name",
      header: "Nome",
      render: (banner) => (
        <div>
          <p className="font-medium text-foreground">{banner.name}</p>
          {banner.link_url && (
            <p className="mt-0.5 max-w-40 truncate text-xs text-muted-foreground">
              {banner.link_url}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "available_locales",
      header: "Idiomas",
      render: (banner) => (
        <LocaleFlagsCell
          locales={banner.available_locales ?? []}
          emptyMeansAll
        />
      ),
    },
    {
      key: "display_from",
      header: "Exibição",
      render: (banner) => {
        const dateRange = formatDateRange(
          banner.display_from,
          banner.display_until,
          timeZone,
        );
        const effectiveStatus = getEffectiveBannerStatus(banner, now);
        const label =
          effectiveStatus === "ACTIVE"
            ? "Visível"
            : effectiveStatus === "INACTIVE"
              ? banner.status === "SCHEDULED"
                ? "Encerrado"
                : "Inativo"
              : "Agendado";
        return (
          <div className="min-w-0 space-y-1">
            <StatusBadge
              status={effectiveStatus}
              label={label}
              tooltip={
                dateRange === "—"
                  ? "Agendado sem período definido"
                  : `${label}: ${dateRange}`
              }
            />
            {dateRange !== "—" && (
              <p className="max-w-56 text-xs text-muted-foreground">
                {dateRange}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (banner) => (
        <div className="flex items-center gap-2">
          {banner.status !== "SCHEDULED" && (
            <AdminStatusToggle
              active={banner.status === "ACTIVE"}
              isPending={updateBanner.isPending}
              onToggle={() => {
                const newStatus =
                  banner.status === "ACTIVE"
                    ? ("INACTIVE" as const)
                    : ("ACTIVE" as const);
                updateBanner.mutate({
                  id: banner.id,
                  body: { status: newStatus },
                });
              }}
            />
          )}
          <StatusBadge status={banner.status} />
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (banner) => (
        <AdminRowActions>
          <AdminRowAction href={`/admin/banners/${banner.id}`}>
            Editar
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  const createBannerAction = (
    <Link
      href="/admin/banners/novo"
      className="flex items-center gap-1.5 rounded-md bg-foreground px-3 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-80"
    >
      <Plus className="size-4" />
      Novo banner
    </Link>
  );

  return (
    <AdminPageLayout>
      <AdminDataTable
        columns={columns}
        data={banners}
        isLoading={isLoading}
        error={isError ? "Não foi possível carregar os banners." : undefined}
        keyExtractor={(banner) => banner.id}
        emptyTitle={
          hasFilters ? "Nenhum banner encontrado" : "Nenhum banner cadastrado"
        }
        emptyDescription={
          hasFilters
            ? "Altere os filtros para ver outros banners."
            : "Crie um banner para destacar campanhas na página inicial."
        }
        emptyIcon={ImageIcon}
        toolbar={toolbar}
        action={<AdminActionBar>{createBannerAction}</AdminActionBar>}
        reorder={{
          disabled: hasFilters || banners.length !== data?.total,
          disabledReason: hasFilters
            ? "Limpe os filtros para reordenar os banners."
            : "A ordem só pode ser alterada quando todos os banners estão carregados.",
          getLabel: (banner) => banner.name,
          onMove: async ({ item, toIndex }) => {
            await repositionBanner.mutateAsync({
              id: item.id,
              position: toIndex,
            });
          },
        }}
      />
    </AdminPageLayout>
  );
}
