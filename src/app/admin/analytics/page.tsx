"use client";

import {
  useGetApiAuthMe,
  useGetApiLegalPages,
  useGetApiLibrary,
  useGetApiPagesSlugCms,
  useGetApiProductsAdmin,
} from "@/api/stetsom";
import type {
  CmsProductRow,
  GetApiAnalyticsSummary200,
  LegalPage,
  LibraryAsset,
  PagePayload,
} from "@/api/stetsom/model";
import { useQuery } from "@tanstack/react-query";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { useRegisterHeaderToolbar } from "@/app/admin/_components/admin-route-meta";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Eye,
  FileText,
  MousePointerClick,
  Package,
  Search,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

type Metric = keyof GetApiAnalyticsSummary200["totals"];
type Summary = GetApiAnalyticsSummary200;
type ContentType = "page" | "product" | "material";
type AnalyticsContext = "overview" | ContentType;
type ContentOption = { id: string; contentId: string; name: string };

const metricLabels: Record<Metric, string> = {
  pageViews: "Visualizações de páginas",
  productViews: "Visualizações de produtos",
  materialDownloads: "Downloads de materiais",
  searches: "Buscas realizadas",
  searchesWithoutResults: "Buscas sem resultados",
  serviceSearches: "Buscas por assistência",
  serviceSearchesWithoutResults: "Buscas sem unidades",
  formSubmissions: "Contatos enviados",
  contentClicks: "Cliques em destaques",
};

const primaryMetrics: Metric[] = [
  "pageViews",
  "productViews",
  "searches",
  "materialDownloads",
];
const secondaryMetrics: Metric[] = [
  "searchesWithoutResults",
  "serviceSearches",
  "serviceSearchesWithoutResults",
  "formSubmissions",
  "contentClicks",
];
const metricIcons: Record<Metric, typeof Eye> = {
  pageViews: Eye,
  productViews: Package,
  materialDownloads: Download,
  searches: Search,
  searchesWithoutResults: Search,
  serviceSearches: Activity,
  serviceSearchesWithoutResults: TriangleAlert,
  formSubmissions: FileText,
  contentClicks: MousePointerClick,
};
const metricColors: Record<
  Metric,
  { card: string; icon: string; chart: string; point: string; marker: string }
> = {
  pageViews: {
    card: "border-l-sky-500",
    icon: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    chart: "stroke-sky-600 dark:stroke-sky-400",
    point: "fill-sky-600 dark:fill-sky-400",
    marker: "bg-sky-600 dark:bg-sky-400",
  },
  productViews: {
    card: "border-l-violet-500",
    icon: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
    chart: "stroke-violet-600 dark:stroke-violet-400",
    point: "fill-violet-600 dark:fill-violet-400",
    marker: "bg-violet-600 dark:bg-violet-400",
  },
  materialDownloads: {
    card: "border-l-cyan-600",
    icon: "bg-cyan-500/10 text-cyan-800 dark:text-cyan-300",
    chart: "stroke-cyan-700 dark:stroke-cyan-400",
    point: "fill-cyan-700 dark:fill-cyan-400",
    marker: "bg-cyan-700 dark:bg-cyan-400",
  },
  searches: {
    card: "border-l-indigo-500",
    icon: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
    chart: "stroke-indigo-600 dark:stroke-indigo-400",
    point: "fill-indigo-600 dark:fill-indigo-400",
    marker: "bg-indigo-600 dark:bg-indigo-400",
  },
  searchesWithoutResults: {
    card: "border-l-amber-500",
    icon: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
    chart: "stroke-amber-600 dark:stroke-amber-400",
    point: "fill-amber-600 dark:fill-amber-400",
    marker: "bg-amber-600 dark:bg-amber-400",
  },
  serviceSearches: {
    card: "border-l-teal-600",
    icon: "bg-teal-500/10 text-teal-800 dark:text-teal-300",
    chart: "stroke-teal-700 dark:stroke-teal-400",
    point: "fill-teal-700 dark:fill-teal-400",
    marker: "bg-teal-700 dark:bg-teal-400",
  },
  serviceSearchesWithoutResults: {
    card: "border-l-orange-500",
    icon: "bg-orange-500/10 text-orange-800 dark:text-orange-300",
    chart: "stroke-orange-600 dark:stroke-orange-400",
    point: "fill-orange-600 dark:fill-orange-400",
    marker: "bg-orange-600 dark:bg-orange-400",
  },
  formSubmissions: {
    card: "border-l-emerald-600",
    icon: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
    chart: "stroke-emerald-700 dark:stroke-emerald-400",
    point: "fill-emerald-700 dark:fill-emerald-400",
    marker: "bg-emerald-700 dark:bg-emerald-400",
  },
  contentClicks: {
    card: "border-l-rose-500",
    icon: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    chart: "stroke-rose-600 dark:stroke-rose-400",
    point: "fill-rose-600 dark:fill-rose-400",
    marker: "bg-rose-600 dark:bg-rose-400",
  },
};
type PageSlug = "home" | "catalog" | "about" | "support";
const pageLabels: Record<PageSlug, string> = {
  home: "Home",
  catalog: "Catálogo de produtos",
  about: "Sobre a Stetsom",
  support: "Suporte técnico",
};
const contextLabels: Record<AnalyticsContext, string> = {
  overview: "Visão geral",
  page: "Páginas",
  product: "Produtos",
  material: "Materiais",
};
const contextMetric: Record<ContentType, Metric> = {
  page: "pageViews",
  product: "productViews",
  material: "materialDownloads",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("pt-BR", { timeZone: "UTC" });
const dateValue = (date: Date) => date.toISOString().slice(0, 10);
const subscribeToAnalyticsFilters = (callback: () => void) => {
  window.addEventListener("popstate", callback);
  window.addEventListener("analytics-filter-change", callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener("analytics-filter-change", callback);
  };
};
const getAnalyticsFilterSearch = () => window.location.search;
const getServerAnalyticsFilterSearch = () => "";

function defaultDates() {
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 29);
  return { from: dateValue(start), to: dateValue(end) };
}

function reportPeriod(from: string, to: string) {
  return {
    from: new Date(`${from}T00:00:00.000Z`).toISOString(),
    to: new Date(
      new Date(`${to}T00:00:00.000Z`).getTime() + 86400000,
    ).toISOString(),
  };
}

function validDateParam(value: string | null, fallback: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? fallback
    : value;
}

function getTrendCopy(current: number, previous: number, metric: Metric) {
  if (previous === 0) {
    return {
      text: current
        ? "Sem histórico no período anterior"
        : "Sem atividade nos períodos",
      tone: "neutral" as const,
      direction: "flat" as const,
    };
  }
  const difference = current - previous;
  const percent = Math.round((difference / previous) * 100);
  if (difference === 0) {
    return {
      text: "Sem alteração no período",
      tone: "neutral" as const,
      direction: "flat" as const,
    };
  }
  const unfavorable =
    metric === "searchesWithoutResults" ||
    metric === "serviceSearchesWithoutResults";
  const increased = difference > 0;
  return {
    text: `${increased ? "+" : ""}${percent}% em relação ao período anterior`,
    tone:
      increased === unfavorable ? ("negative" as const) : ("positive" as const),
    direction: increased ? ("up" as const) : ("down" as const),
  };
}

function makePageOptions(pages: (PagePayload | undefined)[]): ContentOption[] {
  return pages.flatMap((page) =>
    page
      ? [
          {
            id: `cms-page:${page.id}`,
            contentId: `cms-page:${page.id}`,
            name: pageLabels[page.slug as keyof typeof pageLabels] ?? page.slug,
          },
        ]
      : [],
  );
}

function legalPageOptions(pages: LegalPage[], locale: string): ContentOption[] {
  return pages
    .filter((page) => page.published && page.kind === "PAGE")
    .map((page) => ({
      id: page.id,
      contentId: `legal-page:${page.id}`,
      name:
        (locale === "en"
          ? page.title.en
          : locale === "es"
            ? page.title.es
            : null) ||
        page.title.pt ||
        page.title.en ||
        page.title.es ||
        "Página legal sem título",
    }));
}

function productOptions(products: CmsProductRow[]): ContentOption[] {
  return products.map((product) => ({
    id: product.id,
    contentId: product.id,
    name: product.name,
  }));
}

function materialOptions(assets: LibraryAsset[]): ContentOption[] {
  return assets.map((asset) => ({
    id: asset.id,
    contentId: asset.id,
    name: asset.filename,
  }));
}

function MetricCard({
  metric,
  value,
  previous,
  prominent = false,
}: {
  metric: Metric;
  value: number;
  previous: number;
  prominent?: boolean;
}) {
  const Icon = metricIcons[metric];
  const colors = metricColors[metric];
  const trend = getTrendCopy(value, previous, metric);
  const TrendIcon = trend.direction === "up" ? ArrowUpRight : ArrowDownRight;
  return (
    <article
      className={cn(
        "rounded-card border border-l-4 border-border bg-card",
        colors.card,
        prominent ? "p-4 lg:p-5" : "p-3.5",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2
          className={cn(
            "leading-5",
            prominent
              ? "text-sm text-muted-foreground"
              : "text-xs text-muted-foreground",
          )}
        >
          {metricLabels[metric]}
        </h2>
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg",
            colors.icon,
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <p
        className={cn(
          "mt-2 font-semibold tracking-tight tabular-nums",
          prominent ? "text-3xl" : "text-2xl",
        )}
      >
        {value.toLocaleString("pt-BR")}
      </p>
      <p
        className={cn(
          "mt-2 flex items-center gap-1 text-xs",
          trend.tone === "positive" && "text-emerald-700 dark:text-emerald-400",
          trend.tone === "negative" && "text-amber-700 dark:text-amber-400",
          trend.tone === "neutral" && "text-muted-foreground",
        )}
      >
        {trend.direction !== "flat" && (
          <TrendIcon aria-hidden="true" className="size-3.5" />
        )}
        {trend.text}
      </p>
    </article>
  );
}

function TrendChart({
  points,
  metric,
}: {
  points: Summary["daily"];
  metric: Metric;
}) {
  const colors = metricColors[metric];
  const values = points.map((point) => point[metric]);
  const valueMin = Math.min(...values);
  const valueMax = Math.max(...values);
  const rangePadding = Math.max(
    1,
    (valueMax - valueMin) * 0.18,
    valueMax * 0.03,
  );
  const scaleMin = Math.max(0, valueMin - rangePadding);
  const scaleMax = valueMax + rangePadding;
  const plotTop = 7;
  const plotBottom = 43;
  const coordinates = values.map((value, index) => ({
    x: points.length <= 1 ? 50 : (index / (points.length - 1)) * 100,
    y:
      plotBottom -
      ((value - scaleMin) / Math.max(1, scaleMax - scaleMin)) *
        (plotBottom - plotTop),
    value,
  }));
  const line = coordinates.map(({ x, y }) => `${x},${y}`).join(" ");
  const visibleDates =
    points.length <= 3
      ? points.map((point) => formatDate(point.date))
      : [points[0], points[Math.floor((points.length - 1) / 2)], points.at(-1)]
          .filter((point): point is NonNullable<typeof point> => Boolean(point))
          .map((point) => formatDate(point.date));

  return (
    <div className="mt-5">
      {points.length ? (
        <>
          <div
            role="group"
            aria-label={`${metricLabels[metric]} por dia no período selecionado`}
            className="rounded-lg bg-muted/35 px-2 pt-3"
          >
            <div className="relative">
              <svg
                viewBox="0 0 100 50"
                preserveAspectRatio="none"
                className="h-52 w-full overflow-visible sm:h-56"
                aria-hidden="true"
              >
                <line
                  x1="0"
                  y1={plotBottom}
                  x2="100"
                  y2={plotBottom}
                  className="stroke-border"
                  strokeWidth="0.5"
                />
                <line
                  x1="0"
                  y1={(plotTop + plotBottom) / 2}
                  x2="100"
                  y2={(plotTop + plotBottom) / 2}
                  className="stroke-border/60"
                  strokeWidth="0.35"
                  strokeDasharray="1 1"
                />
                <polyline
                  points={line}
                  fill="none"
                  className={colors.chart}
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {coordinates.map((point, index) => {
                const date = points[index]?.date ?? "";
                const formattedDate = formatDate(date);
                const formattedValue = point.value.toLocaleString("pt-BR");
                const accessibleLabel = `${formattedDate} · ${metricLabels[metric]}: ${formattedValue}`;

                const tooltipId = `analytics-point-${date}`;

                return (
                  <button
                    key={date}
                    type="button"
                    aria-label={accessibleLabel}
                    aria-describedby={tooltipId}
                    title={accessibleLabel}
                    className="group/point absolute z-10 flex size-5 -translate-x-1/2 -translate-y-1/2 cursor-help items-center justify-center rounded-full bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    style={{
                      left: `${point.x}%`,
                      top: `${(point.y / 50) * 100}%`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "block aspect-square h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-background",
                        colors.marker,
                      )}
                    />
                    <span
                      id={tooltipId}
                      role="tooltip"
                      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 flex-col items-start gap-0.5 rounded-md bg-foreground px-3 py-1.5 text-xs whitespace-nowrap text-background shadow-md group-hover/point:flex group-focus-visible/point:flex"
                    >
                      <span className="font-semibold">{formattedDate}</span>
                      <span>
                        {metricLabels[metric]}: {formattedValue}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            {visibleDates.map((date, index) => (
              <span key={`${date}-${index}`}>{date}</span>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Escala vertical: {Math.floor(scaleMin).toLocaleString("pt-BR")} a{" "}
            {Math.ceil(scaleMax).toLocaleString("pt-BR")}. A tabela mostra os
            valores exatos.
          </p>
          <div
            role="region"
            aria-label={`Dados diários: ${metricLabels[metric]}`}
            className="mt-4 max-h-[min(28rem,40dvh)] overflow-auto overscroll-contain rounded-lg border border-border/70"
          >
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                {metricLabels[metric]} por dia
              </caption>
              <thead className="sticky top-0 z-10 bg-card text-xs text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="px-3 py-2">
                    Data
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {metricLabels[metric]}
                  </th>
                </tr>
              </thead>
              <tbody>
                {points.map((point) => (
                  <tr key={point.date} className="border-b last:border-0">
                    <td className="px-3 py-2">{formatDate(point.date)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {point[metric].toLocaleString("pt-BR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="rounded-lg bg-muted/35 px-4 py-12 text-center text-sm text-muted-foreground">
          Ainda não há dados para este período.
        </p>
      )}
    </div>
  );
}

function RankingCard({
  title,
  rows,
  onSelect,
}: {
  title: string;
  rows: Summary["topPages"];
  onSelect: (row: Summary["topPages"][number]) => void;
}) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <article className="rounded-card border border-border bg-card p-4 lg:p-5">
      <h2 className="font-semibold">{title}</h2>
      {rows.length ? (
        <ol className="mt-4 space-y-3">
          {rows.map((row) => (
            <li key={row.contentId}>
              <button
                type="button"
                onClick={() => onSelect(row)}
                aria-label={`Ver métricas de ${row.label}`}
                className="group w-full rounded-md px-1 py-1 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid gap-1.5">
                  <span className="flex min-w-0 items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate" title={row.label}>
                      {row.label}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">
                      {row.count.toLocaleString("pt-BR")}
                    </span>
                  </span>
                  <span
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-primary/75 transition-[width] group-hover:bg-primary"
                      style={{ width: `${(row.count / max) * 100}%` }}
                    />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Sem registros com estes filtros.
        </p>
      )}
    </article>
  );
}

export default function AnalyticsPage() {
  const user = useGetApiAuthMe();
  const canExport =
    user.data?.role === "ADMIN" || user.data?.role === "SUPER_ADMIN";
  const [initialDates] = useState(defaultDates);
  const search = useSyncExternalStore(
    subscribeToAnalyticsFilters,
    getAnalyticsFilterSearch,
    getServerAnalyticsFilterSearch,
  );
  const filterParams = useMemo(() => new URLSearchParams(search), [search]);
  const from = validDateParam(filterParams.get("from"), initialDates.from);
  const to = validDateParam(filterParams.get("to"), initialDates.to);
  const localeValue = filterParams.get("locale") ?? "";
  const locale = ["pt", "en", "es"].includes(localeValue) ? localeValue : "";
  const contextValue = filterParams.get("context") ?? "overview";
  const context = ["overview", "page", "product", "material"].includes(
    contextValue,
  )
    ? (contextValue as AnalyticsContext)
    : "overview";
  const requestedContentId = filterParams.get("contentId") ?? "";
  const contentId =
    context !== "overview" && requestedContentId.length <= 180
      ? requestedContentId
      : "";
  const contentName =
    context === "overview"
      ? ""
      : (filterParams.get("contentName") ?? "").slice(0, 120);
  const selectedRangeDays =
    (new Date(`${to}T00:00:00.000Z`).getTime() -
      new Date(`${from}T00:00:00.000Z`).getTime()) /
      86400000 +
    1;
  const periodIsValid = from <= to && selectedRangeDays <= 400;
  const earliestAllowedDate = new Date(`${to}T00:00:00.000Z`);
  earliestAllowedDate.setUTCDate(earliestAllowedDate.getUTCDate() - 399);
  const minimumFromDate = dateValue(earliestAllowedDate);
  const [contentSearch, setContentSearch] = useState("");
  const [contentQuery, setContentQuery] = useState("");
  const [overviewMetric, setOverviewMetric] = useState<Metric>("pageViews");
  const [exportState, setExportState] = useState("");

  function updateFilters(
    values: Partial<
      Record<
        "from" | "to" | "locale" | "context" | "contentId" | "contentName",
        string
      >
    >,
  ) {
    const next = new URLSearchParams(filterParams);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const queryString = next.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${queryString ? `?${queryString}` : ""}`,
    );
    window.dispatchEvent(new Event("analytics-filter-change"));
  }

  useEffect(() => {
    const timer = window.setTimeout(
      () => setContentQuery(contentSearch.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [contentSearch]);

  const shouldLoadPages = context === "page";
  const legalPagesQuery = useGetApiLegalPages({
    query: { enabled: shouldLoadPages },
  });
  const homePageQuery = useGetApiPagesSlugCms("home", {
    query: { enabled: shouldLoadPages },
  });
  const catalogPageQuery = useGetApiPagesSlugCms("catalog", {
    query: { enabled: shouldLoadPages },
  });
  const aboutPageQuery = useGetApiPagesSlugCms("about", {
    query: { enabled: shouldLoadPages },
  });
  const supportPageQuery = useGetApiPagesSlugCms("support", {
    query: { enabled: shouldLoadPages },
  });
  const pageQueriesLoading =
    homePageQuery.isLoading ||
    catalogPageQuery.isLoading ||
    aboutPageQuery.isLoading ||
    supportPageQuery.isLoading ||
    legalPagesQuery.isLoading;
  const pageQueriesError =
    homePageQuery.isError ||
    catalogPageQuery.isError ||
    aboutPageQuery.isError ||
    supportPageQuery.isError ||
    legalPagesQuery.isError;
  const productsQuery = useGetApiProductsAdmin(
    {
      q: contentQuery || undefined,
      status: "PUBLISHED",
      page: 1,
      pageSize: 20,
    },
    { query: { enabled: context === "product" && contentQuery.length >= 2 } },
  );
  const materialsQuery = useGetApiLibrary(
    {
      q: contentQuery || undefined,
      types: "MANUAL,CATALOG,CERTIFICATE,PDF,OTHER",
      limit: 20,
      offset: 0,
    },
    { query: { enabled: context === "material" && contentQuery.length >= 2 } },
  );

  const pages = useMemo(
    () =>
      makePageOptions([
        homePageQuery.data,
        catalogPageQuery.data,
        aboutPageQuery.data,
        supportPageQuery.data,
      ]).concat(legalPageOptions(legalPagesQuery.data ?? [], locale)),
    [
      homePageQuery.data,
      catalogPageQuery.data,
      aboutPageQuery.data,
      supportPageQuery.data,
      legalPagesQuery.data,
      locale,
    ],
  );
  const products = useMemo(
    () => productOptions(productsQuery.data?.items ?? []),
    [productsQuery.data?.items],
  );
  const materials = useMemo(
    () => materialOptions(materialsQuery.data?.items ?? []),
    [materialsQuery.data?.items],
  );
  const options =
    context === "page" ? pages : context === "product" ? products : materials;
  const selectedOption =
    options.find((option) => option.contentId === contentId) ??
    (contentId
      ? {
          id: contentId,
          contentId,
          name: contentName || "Conteúdo selecionado",
        }
      : null);

  const query = useQuery({
    queryKey: ["analytics-summary", from, to, locale, context, contentId],
    enabled: periodIsValid,
    queryFn: async () => {
      const period = reportPeriod(from, to);
      const params = new URLSearchParams(period);
      if (locale) params.set("locale", locale);
      if (context !== "overview") params.set("contentType", context);
      if (context !== "overview" && contentId)
        params.set("contentId", contentId);
      const response = await fetch(`/api/bff/analytics/summary?${params}`);
      if (!response.ok)
        throw new Error("Não foi possível carregar as métricas.");
      return response.json() as Promise<Summary>;
    },
  });

  async function exportCsv() {
    setExportState("Preparando arquivo…");
    try {
      const response = await fetch("/api/bff/analytics/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...reportPeriod(from, to),
          ...(locale ? { locale } : {}),
          ...(context !== "overview" ? { contentType: context } : {}),
          ...(context !== "overview" && contentId ? { contentId } : {}),
        }),
      });
      const result = (await response.json()) as {
        csv?: string;
        filename?: string;
        error?: { message?: string };
      };
      if (!response.ok || !result.csv || !result.filename) {
        throw new Error(
          result.error?.message ?? "Não foi possível exportar esses dados.",
        );
      }
      const url = URL.createObjectURL(
        new Blob([result.csv], { type: "text/csv;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = result.filename;
      link.click();
      URL.revokeObjectURL(url);
      setExportState(
        "CSV baixado. A exportação foi registrada no histórico de atividades.",
      );
    } catch (error) {
      setExportState(
        error instanceof Error ? error.message : "Falha ao exportar.",
      );
    }
  }

  const contentFilter =
    context === "overview" ? null : (
      <label className="grid w-60 min-w-56 gap-1 text-xs">
        {context === "page"
          ? "Página"
          : context === "product"
            ? "Produto"
            : "Material"}
        <Combobox<ContentOption>
          items={options}
          value={selectedOption}
          onValueChange={(option) => {
            updateFilters({
              contentId: option?.contentId ?? "",
              contentName: option?.name ?? "",
            });
            setContentSearch("");
            setContentQuery("");
          }}
          itemToStringLabel={(option) => option?.name ?? ""}
          onOpenChange={(open) => {
            if (open && context === "page") setContentSearch("");
          }}
        >
          <ComboboxInput
            aria-label={contextLabels[context]}
            placeholder={
              selectedOption?.name ??
              (context === "page"
                ? "Todas as páginas"
                : `Buscar ${context === "product" ? "produto" : "material"}`)
            }
            showClear={Boolean(contentId)}
            onChange={(event) => setContentSearch(event.target.value)}
          />
          <ComboboxContent>
            {context === "page" && pageQueriesLoading && (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                Carregando páginas…
              </p>
            )}
            {context === "page" && pageQueriesError && (
              <p className="px-3 py-2 text-sm text-destructive">
                Não foi possível carregar páginas.
              </p>
            )}
            {context === "product" && productsQuery.isLoading && (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                Buscando produtos…
              </p>
            )}
            {context === "product" && productsQuery.isError && (
              <p className="px-3 py-2 text-sm text-destructive">
                Não foi possível buscar produtos.
              </p>
            )}
            {context === "material" && materialsQuery.isLoading && (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                Buscando materiais…
              </p>
            )}
            {context === "material" && materialsQuery.isError && (
              <p className="px-3 py-2 text-sm text-destructive">
                Não foi possível buscar materiais.
              </p>
            )}
            <ComboboxEmpty>
              {context === "page"
                ? pageQueriesLoading
                  ? "Carregando páginas…"
                  : pageQueriesError
                    ? "A busca de páginas falhou."
                    : "Nenhuma página encontrada."
                : contentSearch.trim().length < 2
                  ? "Digite ao menos 2 caracteres para buscar."
                  : "Nenhum conteúdo encontrado."}
            </ComboboxEmpty>
            {((context === "product" &&
              !productsQuery.isLoading &&
              !productsQuery.isError) ||
              (context === "material" &&
                !materialsQuery.isLoading &&
                !materialsQuery.isError) ||
              (context === "page" &&
                !pageQueriesLoading &&
                !pageQueriesError)) && (
              <ComboboxList>
                {options.map((option) => (
                  <ComboboxItem key={option.id} value={option}>
                    {option.name}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            )}
          </ComboboxContent>
        </Combobox>
        {context !== "page" && (
          <span className="text-[11px] text-muted-foreground">
            Digite 2 ou mais caracteres para buscar.
          </span>
        )}
      </label>
    );

  const filterToolbar = (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-3 border-t bg-card px-5 py-3 lg:px-6">
      <div className="grid min-w-40 gap-1 text-xs">
        <span>Período inicial</span>
        <DatePicker
          label="Data inicial"
          value={from}
          minDate={minimumFromDate}
          maxDate={to}
          onChange={(value) => updateFilters({ from: value })}
        />
      </div>
      <div className="grid min-w-40 gap-1 text-xs">
        <span>Período final</span>
        <DatePicker
          label="Data final"
          value={to}
          minDate={from}
          maxDate={initialDates.to}
          onChange={(value) => updateFilters({ to: value })}
        />
      </div>
      <label className="grid gap-1 text-xs">
        Idioma
        <select
          aria-label="Idioma"
          value={locale}
          onChange={(event) => updateFilters({ locale: event.target.value })}
          className="h-9 min-w-32 rounded-md border bg-background px-2 text-sm"
        >
          <option value="">Todos</option>
          <option value="pt">Português</option>
          <option value="en">English</option>
          <option value="es">Español</option>
        </select>
      </label>
      <label className="grid gap-1 text-xs">
        Ver dados de
        <select
          aria-label="Contexto do relatório"
          value={context}
          onChange={(event) => {
            updateFilters({
              context: event.target.value,
              contentId: "",
              contentName: "",
            });
            setContentSearch("");
            setContentQuery("");
          }}
          className="h-9 min-w-36 rounded-md border bg-background px-2 text-sm"
        >
          {Object.entries(contextLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {contentFilter}
      {canExport && (
        <button
          type="button"
          onClick={() => void exportCsv()}
          disabled={!periodIsValid}
          className="mt-5 h-9 shrink-0 rounded-md border px-3 text-sm font-medium hover:bg-muted"
        >
          Exportar CSV
        </button>
      )}
    </div>
  );
  useRegisterHeaderToolbar(filterToolbar);

  const reportMetric =
    context === "overview" ? overviewMetric : contextMetric[context];
  const chartMetrics = context === "overview" ? primaryMetrics : [reportMetric];
  const summary = query.data;
  const trendPoints = summary?.daily ?? [];
  const collectionDetails = summary && (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <p>
        {summary.collectedSince
          ? `Coleta iniciada em ${formatDate(summary.collectedSince)}`
          : "A coleta começa após autorização nas preferências de cookies."}
        {summary.availableFrom &&
          ` · Dados disponíveis desde ${formatDate(summary.availableFrom)}`}
      </p>
      {summary.updatedAt && (
        <p>
          Atualizado em {new Date(summary.updatedAt).toLocaleString("pt-BR")}
        </p>
      )}
    </div>
  );

  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onPrimary={() => void query.refetch()}
          primaryLabel="Atualizar métricas"
          isPrimaryLoading={query.isFetching}
          isPrimaryDisabled={!periodIsValid}
        />
      }
    >
      <div className="mx-auto w-full max-w-7xl space-y-6">
        {!periodIsValid ? (
          <p
            role="alert"
            className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm"
          >
            Escolha um intervalo válido de até 400 dias para consultar os dados.
          </p>
        ) : query.isLoading ? (
          <div
            role="status"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {primaryMetrics.map((metric) => (
              <div
                key={metric}
                className="h-32 animate-pulse rounded-card border bg-card"
              />
            ))}
            <span className="sr-only">Carregando métricas…</span>
          </div>
        ) : query.isError ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
          >
            As métricas não estão disponíveis agora. Tente novamente.
          </p>
        ) : summary ? (
          <>
            {collectionDetails}
            {summary.truncated && (
              <p
                role="status"
                className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm"
              >
                O período começa antes dos dados disponíveis. Os totais
                consideram apenas os dias já coletados.
              </p>
            )}

            {context === "overview" ? (
              <section
                aria-label="Indicadores principais"
                className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
              >
                {primaryMetrics.map((metric) => (
                  <MetricCard
                    key={metric}
                    metric={metric}
                    value={summary.totals[metric]}
                    previous={summary.previousTotals[metric]}
                    prominent
                  />
                ))}
              </section>
            ) : (
              <section
                aria-label="Indicador do relatório"
                className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
              >
                <div className="sm:col-span-2 xl:col-span-2">
                  <MetricCard
                    metric={reportMetric}
                    value={summary.totals[reportMetric]}
                    previous={summary.previousTotals[reportMetric]}
                    prominent
                  />
                </div>
                {contentId && (
                  <div className="flex flex-col justify-center rounded-card border border-border bg-primary/5 p-4 lg:p-5">
                    <span className="text-xs text-muted-foreground">
                      Conteúdo selecionado
                    </span>
                    <strong
                      className="mt-1 truncate text-lg"
                      title={contentName}
                    >
                      {contentName || selectedOption?.name || "Conteúdo"}
                    </strong>
                    <span className="mt-1 text-xs text-muted-foreground">
                      Comparação com o período anterior de mesma duração
                    </span>
                  </div>
                )}
              </section>
            )}

            {context === "overview" && (
              <section
                aria-label="Indicadores de apoio"
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
              >
                {secondaryMetrics.map((metric) => (
                  <MetricCard
                    key={metric}
                    metric={metric}
                    value={summary.totals[metric]}
                    previous={summary.previousTotals[metric]}
                  />
                ))}
              </section>
            )}

            <section
              className="rounded-card border border-border bg-card p-4 lg:p-5"
              aria-labelledby="analytics-trend-title"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium tracking-wide text-primary uppercase">
                    {contextLabels[context]}
                  </p>
                  <h2
                    id="analytics-trend-title"
                    className="mt-1 text-lg font-semibold"
                  >
                    Tendência no período
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {metricLabels[reportMetric]} · compare o dia a dia do
                    intervalo selecionado.
                  </p>
                </div>
                {context === "overview" && (
                  <label className="grid gap-1 text-xs">
                    Métrica do gráfico
                    <select
                      aria-label="Métrica do gráfico"
                      value={overviewMetric}
                      onChange={(event) =>
                        setOverviewMetric(event.target.value as Metric)
                      }
                      className="h-9 min-w-48 rounded-md border bg-background px-2 text-sm"
                    >
                      {chartMetrics.map((metric) => (
                        <option key={metric} value={metric}>
                          {metricLabels[metric]}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <TrendChart points={trendPoints} metric={reportMetric} />
            </section>

            {!contentId && context === "overview" && (
              <section
                className="grid gap-4 lg:grid-cols-3"
                aria-label="Conteúdos em destaque"
              >
                <RankingCard
                  title="Páginas mais acessadas"
                  rows={summary.topPages}
                  onSelect={(row) =>
                    updateFilters({
                      context: "page",
                      contentId: row.contentId,
                      contentName: row.label,
                    })
                  }
                />
                <RankingCard
                  title="Produtos mais visualizados"
                  rows={summary.topProducts}
                  onSelect={(row) =>
                    updateFilters({
                      context: "product",
                      contentId: row.contentId,
                      contentName: row.label,
                    })
                  }
                />
                <RankingCard
                  title="Materiais mais baixados"
                  rows={summary.topMaterials}
                  onSelect={(row) =>
                    updateFilters({
                      context: "material",
                      contentId: row.contentId,
                      contentName: row.label,
                    })
                  }
                />
              </section>
            )}
            {!contentId && context !== "overview" && (
              <section
                className="grid gap-4 lg:grid-cols-2"
                aria-label={`Conteúdos de ${contextLabels[context].toLocaleLowerCase("pt-BR")}`}
              >
                {context === "page" && (
                  <RankingCard
                    title="Páginas mais acessadas"
                    rows={summary.topPages}
                    onSelect={(row) =>
                      updateFilters({
                        context: "page",
                        contentId: row.contentId,
                        contentName: row.label,
                      })
                    }
                  />
                )}
                {context === "product" && (
                  <RankingCard
                    title="Produtos mais visualizados"
                    rows={summary.topProducts}
                    onSelect={(row) =>
                      updateFilters({
                        context: "product",
                        contentId: row.contentId,
                        contentName: row.label,
                      })
                    }
                  />
                )}
                {context === "material" && (
                  <RankingCard
                    title="Materiais mais baixados"
                    rows={summary.topMaterials}
                    onSelect={(row) =>
                      updateFilters({
                        context: "material",
                        contentId: row.contentId,
                        contentName: row.label,
                      })
                    }
                  />
                )}
                <aside className="flex items-start gap-3 rounded-card border border-border bg-muted/25 p-4 text-sm text-muted-foreground">
                  <Activity
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  <p>
                    Os dados são totais diários agregados. Para jornadas
                    individuais e origem detalhada, use um provedor externo
                    configurado em Integrações de Analytics.
                  </p>
                </aside>
              </section>
            )}

            <p
              role="status"
              aria-live="polite"
              className="text-sm text-muted-foreground"
            >
              {exportState}
            </p>
            <p className="text-xs text-muted-foreground">
              O Analytics interno reúne totais agregados e não identifica
              visitantes. Os filtros alteram apenas a consulta dos dados já
              coletados.
            </p>
          </>
        ) : null}
      </div>
    </AdminPageLayout>
  );
}
