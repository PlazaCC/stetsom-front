const events = new Set([
  "page_view",
  "search",
  "search_select",
  "catalog_filter",
  "product_impression",
  "product_click",
  "product_view",
  "product_section",
  "material_download",
  "compare",
  "map_search",
  "service_center_select",
  "content_click",
  "content_impression",
  "form_start",
  "form_error",
  "form_attempt",
  "form_submit",
]);
const dimensions = new Set([
  "day",
  "event",
  "path",
  "locale",
  "productId",
  "categoryId",
  "lineId",
  "term",
  "context",
  "materialType",
  "section",
  "position",
  "region",
  "unitId",
  "filter",
  "filterValue",
  "filterAction",
  "resultCount",
  "comparisonSize",
  "deviceType",
  "referrerHost",
  "campaign",
  "source",
  "destination",
  "department",
  "resultPosition",
]);

export type AnalyticsFilterState = {
  from: string;
  to: string;
  locale: string;
  deviceType: string;
  referrerHost: string;
  campaign: string;
  event: string;
  groupBy: string;
  productId: string;
  categoryId: string;
  lineId: string;
  term: string;
  materialType: string;
  section: string;
  region: string;
  unitId: string;
  filterAction: string;
};

type DateDefaults = Pick<AnalyticsFilterState, "from" | "to">;

function safeDate(value: string | null, fallback: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
    ? fallback
    : value;
}

function textValue(params: URLSearchParams, key: string) {
  return (params.get(key) ?? "").trim().slice(0, 120);
}

export function parseAnalyticsFilters(
  search: string,
  defaults: DateDefaults,
): AnalyticsFilterState {
  const params = new URLSearchParams(search);
  const locale = params.get("locale") ?? "";
  const deviceType = params.get("deviceType") ?? "";
  const event = params.get("event") ?? "page_view";
  const groupBy = params.get("groupBy") ?? "path";
  const filterAction = params.get("filterAction") ?? "";
  const from = safeDate(params.get("from"), defaults.from);
  const to = safeDate(params.get("to"), defaults.to);
  const dateRange = from <= to ? { from, to } : defaults;

  return {
    ...dateRange,
    locale: ["pt", "en", "es"].includes(locale) ? locale : "",
    deviceType: ["mobile", "tablet", "desktop"].includes(deviceType)
      ? deviceType
      : "",
    referrerHost: textValue(params, "referrerHost"),
    campaign: textValue(params, "campaign"),
    event: events.has(event) ? event : "page_view",
    groupBy: dimensions.has(groupBy) ? groupBy : "path",
    productId: textValue(params, "productId"),
    categoryId: textValue(params, "categoryId"),
    lineId: textValue(params, "lineId"),
    term: textValue(params, "term"),
    materialType: textValue(params, "materialType"),
    section: textValue(params, "section"),
    region: textValue(params, "region"),
    unitId: textValue(params, "unitId"),
    filterAction: ["apply", "remove"].includes(filterAction)
      ? filterAction
      : "",
  };
}

export function serializeAnalyticsFilters(filters: AnalyticsFilterState) {
  const params = new URLSearchParams();
  params.set("from", filters.from);
  params.set("to", filters.to);
  for (const key of Object.keys(filters) as Array<keyof AnalyticsFilterState>) {
    if (key === "from" || key === "to") continue;
    const value = filters[key];
    if (key === "event" && value === "page_view") continue;
    if (key === "groupBy" && value === "path") continue;
    if (value) params.set(key, value);
  }
  return params.toString();
}
