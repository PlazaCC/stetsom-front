"use client";

import {
  useGetApiAnalyticsSummary,
  useGetApiBanners,
  useGetApiDashboard,
  getGetApiProductsAdminIdQueryOptions,
  useGetApiProductsAdmin,
} from "@/api/stetsom";
import { useQueries } from "@tanstack/react-query";
import type { GetApiAnalyticsSummary200 } from "@/api/stetsom/model";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminDashboardSkeleton } from "@/app/admin/_components/crud/admin-skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAdminInstant, useAdminTimeZone } from "@/lib/admin-datetime";
import { toAnalyticsApiPeriod } from "./analytics/analytics-period";
import { AdminHomeBanners } from "./_components/admin-home-banners";
import { AdminHomeAlerts } from "./_components/admin-home-alerts";
import { AdminHomeStatCard } from "./_components/admin-home-stat-card";
import {
  Activity,
  ArrowRight,
  type LucideIcon,
  Download,
  LogIn,
  LogOut,
  Mail,
  Package,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const QUICK_ICONS: Record<string, LucideIcon> = {
  package: Package,
  image: ImageIcon,
  upload: Upload,
  mail: Mail,
};

const ACTIVITY_STYLE: Record<string, { icon: LucideIcon; className: string }> =
  {
    CREATE: {
      icon: Plus,
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    UPDATE: {
      icon: Pencil,
      className:
        "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    },
    DELETE: {
      icon: Trash2,
      className:
        "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
    },
    PUBLISH: {
      icon: Upload,
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    LOGIN: {
      icon: LogIn,
      className:
        "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
    },
    LOGOUT: { icon: LogOut, className: "bg-muted text-muted-foreground" },
    DOWNLOAD: {
      icon: Download,
      className:
        "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    },
    EXPORT: {
      icon: Download,
      className:
        "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    },
  };

type DashboardActivity = {
  id: string;
  title: string;
  timestamp: string;
  user_name: string;
  action: string;
};

function ActivityItem({
  entry,
  timeZone,
}: {
  entry: DashboardActivity;
  timeZone: string;
}) {
  const visual = ACTIVITY_STYLE[entry.action] ?? {
    icon: Activity,
    className: "bg-muted text-muted-foreground",
  };
  const ActivityIcon = visual.icon;
  const actionText = entry.title
    ? `${entry.title.charAt(0).toLocaleLowerCase("pt-BR")}${entry.title.slice(1)}`
    : "realizou uma ação";

  return (
    <li className="flex items-start gap-3 py-3 first:pt-2">
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${visual.className}`}
      >
        <ActivityIcon aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm leading-5 text-foreground">
          <span className="font-semibold">{entry.user_name || "Usuário"}</span>{" "}
          <span className="text-muted-foreground">{actionText}</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {timeAgo(entry.timestamp, timeZone)}
        </p>
      </div>
    </li>
  );
}

function timeAgo(iso: string, timeZone: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (diffMs < 0) return "agora";
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 10) return "agora";
  if (seconds < 60) return `há ${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${days}d`;
  return formatAdminInstant(iso, timeZone, { day: "2-digit", month: "short" });
}

function getLastTwelveMonthsPeriod() {
  const now = new Date();
  const firstMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
  );
  return {
    from: firstMonth.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

function monthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

function formatMonth(key: string, includeYear = false) {
  const date = new Date(`${key}-01T00:00:00.000Z`);
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    ...(includeYear ? { year: "numeric" as const } : {}),
    timeZone: "UTC",
  })
    .format(date)
    .replace(".", "");
}

type MonthlyAnalytics = {
  key: string;
  pageViews: number;
  productViews: number;
};

function groupAnalyticsByMonth(
  daily: GetApiAnalyticsSummary200["daily"],
  from: string,
  to: string,
): MonthlyAnalytics[] {
  const start = new Date(`${from.slice(0, 7)}-01T00:00:00.000Z`);
  const end = new Date(`${to.slice(0, 7)}-01T00:00:00.000Z`);
  const months: MonthlyAnalytics[] = [];
  for (
    const date = start;
    date <= end;
    date.setUTCMonth(date.getUTCMonth() + 1)
  ) {
    months.push({ key: monthKey(date), pageViews: 0, productViews: 0 });
  }
  const monthIndex = new Map(months.map((month, index) => [month.key, index]));

  for (const day of daily) {
    const index = monthIndex.get(day.date.slice(0, 7));
    if (index === undefined) continue;
    months[index].pageViews += day.pageViews;
    months[index].productViews += day.productViews;
  }

  return months;
}

export default function AdminHome() {
  const dashboard = useGetApiDashboard();
  const [analyticsPeriod] = useState(getLastTwelveMonthsPeriod);
  const analytics = useGetApiAnalyticsSummary(
    toAnalyticsApiPeriod(analyticsPeriod),
  );
  const banners = useGetApiBanners({ limit: 200, status: "SCHEDULED" });
  const scheduledProducts = useGetApiProductsAdmin({
    page: 1,
    pageSize: 8,
    status: "SCHEDULED",
    sort: "newest",
  });
  const productDetails = useQueries({
    queries: (scheduledProducts.data?.items ?? []).map(({ id }) =>
      getGetApiProductsAdminIdQueryOptions(id),
    ),
  });
  const timeZone = useAdminTimeZone();
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    const updateTime = () => setCurrentTime(Date.now());
    updateTime();
    const interval = window.setInterval(updateTime, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  if (dashboard.isLoading) {
    return (
      <AdminPageLayout>
        <AdminDashboardSkeleton />
      </AdminPageLayout>
    );
  }

  if (dashboard.isError || !dashboard.data) {
    return (
      <AdminPageLayout>
        <p role="alert" className="text-destructive">
          Não foi possível carregar o painel.
        </p>
      </AdminPageLayout>
    );
  }

  const { metrics, quickActions, recentActivities } = dashboard.data;
  const getMetric = (id: string) =>
    Number(
      metrics.find((metric) => metric.id === id)?.value ?? 0,
    ).toLocaleString("pt-BR");
  const emailCount = (id: string) => {
    const count = Number(
      metrics.find((metric) => metric.id === id)?.value ?? 0,
    );
    return count > 99 ? "99+" : count.toLocaleString("pt-BR");
  };
  const scheduleItems = [
    ...(banners.data?.items ?? []).flatMap((banner) => {
      const date = banner.scheduled_at;
      if (
        currentTime === null ||
        !date ||
        new Date(date).getTime() <= currentTime
      ) {
        return [];
      }
      return [
        {
          id: banner.id,
          label: `Banner: ${banner.name}`,
          date,
          type: "banner" as const,
        },
      ];
    }),
    ...productDetails.flatMap(({ data }) => {
      const product = data?.product;
      const date = product?.launch_date;
      if (
        currentTime === null ||
        !product ||
        !date ||
        new Date(date).getTime() <= currentTime
      ) {
        return [];
      }
      return [
        {
          id: product.id,
          label: `Lançamento do produto ${product.name.pt}`,
          date,
          type: "product" as const,
        },
      ];
    }),
  ]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 4);

  return (
    <AdminPageLayout>
      <div className="mx-auto w-full max-w-[1440px] space-y-4">
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {dashboard.data.title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {dashboard.data.subtitle}
            </p>
          </div>
          <AdminHomeAlerts />
        </header>

        <section
          aria-label="Resumo do CMS"
          className="grid items-stretch gap-4 lg:grid-cols-[minmax(190px,0.8fr)_minmax(280px,1.5fr)_minmax(270px,310px)]"
        >
          <AdminHomeStatCard
            title="Produtos"
            href="/admin/produtos"
            actionLabel="Ver todos"
            stats={[
              { label: "Ativos", value: getMetric("active_products") },
              {
                label: "Descontinuados",
                value: getMetric("discontinued_products"),
              },
            ]}
          />
          <AdminHomeBanners />
          <AdminHomeStatCard
            title="E-mails"
            href="/admin/mensagens"
            actionLabel="Ver todos"
            stats={[
              { label: "Pendentes", value: emailCount("unread_messages") },
              { label: "Lidos", value: emailCount("read_messages") },
            ]}
          />
        </section>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(270px,310px)]">
          <main className="min-w-0 space-y-4">
            <AnalyticsOverview analytics={analytics} period={analyticsPeriod} />

            <section
              aria-labelledby="admin-home-history-heading"
              className="rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <h2
                  id="admin-home-history-heading"
                  className="text-lg font-semibold"
                >
                  Histórico
                </h2>
                {recentActivities.length > 0 && (
                  <Link
                    href="/admin/historico"
                    className="inline-flex min-h-8 shrink-0 items-center gap-1 text-sm font-medium text-cms-primary hover:underline"
                  >
                    Ver tudo{" "}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </div>
              {recentActivities.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  As ações feitas no CMS aparecerão aqui.
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {recentActivities.slice(0, 5).map((entry) => (
                    <ActivityItem
                      key={entry.id}
                      entry={entry}
                      timeZone={timeZone}
                    />
                  ))}
                </ul>
              )}
            </section>
          </main>

          <aside className="min-w-0 space-y-4">
            <section
              aria-labelledby="admin-home-quick-actions-heading"
              className="rounded-xl border border-border bg-card p-4 sm:p-5"
            >
              <h2
                id="admin-home-quick-actions-heading"
                className="mb-3 text-lg font-semibold"
              >
                Ações rápidas
              </h2>
              <div className="grid gap-2">
                {quickActions.map((action) => {
                  const Icon = QUICK_ICONS[action.icon] ?? Plus;
                  return (
                    <Link
                      key={action.id}
                      href={action.href}
                      className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <Icon className="size-4 shrink-0 text-muted-foreground" />
                      {action.label}
                    </Link>
                  );
                })}
              </div>
            </section>

            <section
              aria-labelledby="admin-home-schedule-heading"
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2
                  id="admin-home-schedule-heading"
                  className="text-base font-semibold"
                >
                  Programação
                </h2>
                {scheduleItems.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {scheduleItems.length} próximos
                  </span>
                )}
              </div>
              {currentTime === null ||
              banners.isLoading ||
              scheduledProducts.isLoading ||
              productDetails.some((query) => query.isLoading) ? (
                <div
                  role="status"
                  aria-label="Carregando programação"
                  className="space-y-3 py-3"
                >
                  <span className="sr-only">Carregando programação…</span>
                  <Skeleton aria-hidden="true" className="h-10 w-full" />
                  <Skeleton aria-hidden="true" className="h-10 w-full" />
                  <Skeleton aria-hidden="true" className="h-10 w-full" />
                </div>
              ) : banners.isError || scheduledProducts.isError ? (
                <p className="py-3 text-sm text-muted-foreground">
                  Não foi possível carregar a programação.
                </p>
              ) : scheduleItems.length === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">
                  Nenhum item programado.
                </p>
              ) : (
                <ul className="max-h-[320px] divide-y divide-border overflow-y-auto pr-1">
                  {scheduleItems.map((item) => (
                    <li
                      key={`${item.type}-${item.id}`}
                      className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-2 py-2 first:pt-1 last:pb-0"
                    >
                      <div className="text-center leading-tight">
                        <p className="text-xs font-medium text-cms-primary uppercase">
                          {formatAdminInstant(item.date, timeZone, {
                            month: "short",
                          }).replace(".", "")}
                        </p>
                        <p className="text-xl font-bold tabular-nums">
                          {formatAdminInstant(item.date, timeZone, {
                            day: "2-digit",
                          })}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">
                          {item.label}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatAdminInstant(item.date, timeZone, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          ·{" "}
                          {item.type === "banner"
                            ? "Banner programado"
                            : "Lançamento de produto"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </AdminPageLayout>
  );
}

function AnalyticsOverview({
  analytics,
  period,
}: {
  analytics: {
    data?: GetApiAnalyticsSummary200;
    isLoading: boolean;
    isError: boolean;
  };
  period: { from: string; to: string };
}) {
  const daily = analytics.data?.daily ?? [];
  const months = groupAnalyticsByMonth(daily, period.from, period.to);
  const maxViews = Math.max(
    1,
    ...months.flatMap((month) => [month.pageViews, month.productViews]),
  );
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat("pt-BR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(new Date(`${value}T12:00:00.000Z`))
      .replace(".", "");
  const periodLabel = `${formatDate(period.from)} – ${formatDate(period.to)}`;
  const latestMonthKey = months.at(-1)?.key;

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Desempenho do site</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Visualização dos últimos 12 meses · {periodLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"
            aria-label="Legenda do gráfico"
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-sm bg-cms-primary"
                aria-hidden="true"
              />
              Acessos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-sm bg-cms-primary/30"
                aria-hidden="true"
              />
              Produtos vistos
            </span>
          </div>
          <Link
            href="/admin/analytics"
            className="inline-flex min-h-8 shrink-0 items-center gap-1 text-sm font-medium text-cms-primary hover:underline"
          >
            <span className="hidden sm:inline">Abrir Analytics</span>
            <span className="sm:hidden">Ver tudo</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      {analytics.isError ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Métricas temporariamente indisponíveis.
        </p>
      ) : analytics.isLoading ? (
        <div
          role="status"
          aria-label="Carregando métricas"
          className="mt-6 space-y-3"
        >
          <span className="sr-only">Carregando métricas…</span>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-40 w-full rounded-card" />
        </div>
      ) : (
        <>
          <div
            className="mt-5 grid h-36 items-end gap-1 border-b border-border px-1 sm:h-40 sm:gap-2"
            style={{
              gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
            }}
            role="img"
            aria-label={`Gráfico mensal dos últimos 12 meses. ${months
              .map(
                (month) =>
                  `${formatMonth(month.key, true)}: ${month.pageViews.toLocaleString("pt-BR")} acessos e ${month.productViews.toLocaleString("pt-BR")} produtos vistos`,
              )
              .join(". ")}`}
          >
            {months.map((month) => {
              const isLatest = month.key === latestMonthKey;
              return (
                <div
                  key={month.key}
                  className="group relative flex h-full min-w-0 items-end justify-center gap-0.5 px-px sm:gap-1 sm:px-0.5"
                >
                  <div
                    className="relative flex h-full min-w-0 flex-1 items-end justify-center"
                    title={`${formatMonth(month.key, true)} · ${month.pageViews.toLocaleString("pt-BR")} acessos`}
                  >
                    {isLatest && (
                      <span
                        className="absolute left-1/2 z-10 w-max -translate-x-1/2 rounded bg-foreground px-1 py-0.5 text-[9px] font-medium text-background sm:text-[10px]"
                        style={{
                          bottom: `calc(${Math.max(2, (month.pageViews / maxViews) * 100)}% + 4px)`,
                        }}
                      >
                        {month.pageViews.toLocaleString("pt-BR")}
                      </span>
                    )}
                    <span
                      className={`block min-h-1 w-full rounded-t-sm ${isLatest ? "bg-cms-primary" : "bg-cms-primary/70"}`}
                      style={{
                        height: `${Math.max(2, (month.pageViews / maxViews) * 100)}%`,
                      }}
                    />
                  </div>
                  <div
                    className="relative flex h-full min-w-0 flex-1 items-end justify-center"
                    title={`${formatMonth(month.key, true)} · ${month.productViews.toLocaleString("pt-BR")} produtos vistos`}
                  >
                    {isLatest && (
                      <span
                        className="absolute left-1/2 z-10 w-max -translate-x-1/2 rounded bg-muted-foreground px-1 py-0.5 text-[9px] font-medium text-background sm:text-[10px]"
                        style={{
                          bottom: `calc(${Math.max(2, (month.productViews / maxViews) * 100)}% + 4px)`,
                        }}
                      >
                        {month.productViews.toLocaleString("pt-BR")}
                      </span>
                    )}
                    <span
                      className="block min-h-1 w-full rounded-t-sm bg-cms-primary/30"
                      style={{
                        height: `${Math.max(2, (month.productViews / maxViews) * 100)}%`,
                      }}
                    />
                  </div>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 rounded-md border border-border bg-popover px-2.5 py-1.5 text-[11px] whitespace-nowrap text-popover-foreground shadow-md group-hover:block"
                  >
                    <span className="font-medium capitalize">
                      {formatMonth(month.key, true)}
                    </span>
                    <br />
                    Acessos: {month.pageViews.toLocaleString("pt-BR")}
                    <br />
                    Produtos vistos:{" "}
                    {month.productViews.toLocaleString("pt-BR")}
                  </div>
                </div>
              );
            })}
          </div>
          <div
            className="mt-1 grid gap-1 text-center text-[10px] text-muted-foreground capitalize"
            style={{
              gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
            }}
            aria-hidden="true"
          >
            {months.map((month) => (
              <span key={month.key} className="truncate">
                {formatMonth(month.key)}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
