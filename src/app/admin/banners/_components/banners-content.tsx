"use client";
import { adminHref } from "@/lib/admin-url";

import {
  AdminFilterBar,
  AdminFilterSearch,
  AdminFilterSelect,
} from "@/app/admin/_components/crud/admin-filter-bar";
import { AdminPrimaryActionLink } from "@/app/admin/_components/crud/admin-primary-action-link";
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
import { useEffect, useState } from "react";
import { useAdminToast } from "@/hooks/use-admin-toast";
import {
  FilterChips,
  type FilterChip,
} from "@/app/admin/_components/crud/filter-chips";
import { getEffectiveBannerStatus } from "@/lib/banner-availability";
import { formatAdminInstant } from "@/lib/admin-datetime";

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
  const [now, setNow] = useState(() => new Date());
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
  useEffect(() => {
    const nextStart = banners
      .filter((banner) => banner.status === "SCHEDULED" && banner.scheduled_at)
      .map((banner) => new Date(banner.scheduled_at!).getTime())
      .filter(
        (timestamp) => Number.isFinite(timestamp) && timestamp > now.getTime(),
      )
      .sort((left, right) => left - right)[0];
    if (nextStart === undefined) return;

    const timer = window.setTimeout(
      () => setNow(new Date()),
      Math.max(0, nextStart - now.getTime()),
    );
    return () => window.clearTimeout(timer);
  }, [banners, now]);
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

  const toolbar = (
    <AdminFilterBar
      summary={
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
      }
    >
      <AdminFilterSearch
        value={inputValue}
        onChange={setInputValue}
        placeholder="Procurar"
      />
      <AdminFilterSelect
        aria-label="Idioma"
        value={locale ?? ""}
        disabled={repositionBanner.isPending}
        onChange={(event) =>
          setLocale(
            (event.target.value || undefined) as GetApiBannersParams["locale"],
          )
        }
      >
        <option value="">Todos os idiomas</option>
        <option value="pt">Português</option>
        <option value="en">Inglês</option>
        <option value="es">Espanhol</option>
      </AdminFilterSelect>
      <AdminFilterSelect
        aria-label="Status"
        value={status ?? ""}
        disabled={repositionBanner.isPending}
        onChange={(event) =>
          setStatus(
            (event.target.value || undefined) as GetApiBannersParams["status"],
          )
        }
      >
        <option value="">Todos os status</option>
        <option value="ACTIVE">Ativo</option>
        <option value="INACTIVE">Inativo</option>
        <option value="SCHEDULED">Agendado</option>
      </AdminFilterSelect>
    </AdminFilterBar>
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
      key: "status",
      header: "Status",
      render: (banner) => {
        const effectiveStatus = getEffectiveBannerStatus(banner, now);
        const scheduledAt = banner.scheduled_at
          ? new Date(banner.scheduled_at)
          : null;
        const invalidSchedule =
          banner.status === "SCHEDULED" &&
          (!scheduledAt || Number.isNaN(scheduledAt.getTime()));
        const tooltip = invalidSchedule
          ? "Agendamento sem data válida. Defina uma data futura."
          : effectiveStatus === "SCHEDULED" && banner.scheduled_at
            ? `Agendado para ${formatAdminInstant(banner.scheduled_at, timeZone)}`
            : undefined;

        return (
          <div className="flex items-center gap-2">
            {getEffectiveBannerStatus(banner, now) !== "SCHEDULED" && (
              <AdminStatusToggle
                active={effectiveStatus === "ACTIVE"}
                isPending={updateBanner.isPending}
                onToggle={() => {
                  const newStatus =
                    effectiveStatus === "ACTIVE"
                      ? ("INACTIVE" as const)
                      : ("ACTIVE" as const);
                  updateBanner.mutate({
                    id: banner.id,
                    body: { status: newStatus },
                  });
                }}
              />
            )}
            <StatusBadge
              status={effectiveStatus}
              label={effectiveStatus === "ACTIVE" ? "Visível" : undefined}
              tooltip={tooltip}
              className={
                invalidSchedule
                  ? "border-amber-400 bg-amber-100 text-amber-700"
                  : undefined
              }
            />
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (banner) => (
        <AdminRowActions>
          <AdminRowAction href={adminHref(`/admin/banners/${banner.id}`)}>
            Editar
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  const createBannerAction = (
    <AdminPrimaryActionLink href={adminHref("/admin/banners/novo")}>
      <Plus className="size-4" />
      Novo banner
    </AdminPrimaryActionLink>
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
