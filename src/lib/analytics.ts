import { sanitizeAnalyticsProperties } from "@/lib/analytics-sanitization";

export const ANALYTICS_CONSENT_EVENT = "stetsom:analytics-consent-changed";
const CONSENT_KEY = "stetsom-cookie-consent";
const CHOICE_KEY = "stetsom-cookie-consent-choice";
const CONSENT_SUBJECT_KEY = "stetsom-cookie-consent-subject";
const CONSENT_TOKEN_KEY = "stetsom-cookie-consent-token";
const CATALOG_VERSION = 8;
const FLUSH_INTERVAL_MS = 1500;
const MAX_BATCH_SIZE = 20;
const CONSENT_TOKEN_RENEWAL_BUFFER_MS = 7 * 24 * 60 * 60 * 1000;

type InternalEventName =
  | "page_view"
  | "product_view"
  | "material_download"
  | "search"
  | "search_no_results"
  | "service_search"
  | "service_search_no_results"
  | "form_submit"
  | "content_click";
type Counter = {
  name: InternalEventName;
  count: number;
  locale: "pt" | "en" | "es";
  content_id?: string;
  content_type?:
    | "page"
    | "category"
    | "product"
    | "material"
    | "manual"
    | "banner"
    | "callout";
};
type Properties = Record<string, unknown>;
type ProviderWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  plausible?: (
    event: string,
    options?: { props?: Record<string, string | number | boolean> },
  ) => void;
};

let consentVersion = "1";
let consentToken = "";
let consentChoiceQueue: Promise<void> = Promise.resolve();
let flushTimer: ReturnType<typeof setTimeout> | undefined;
const pending = new Map<string, Counter>();
let flushInProgress = false;

function safeStorageGet(storage: Storage, key: string) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value);
  } catch {
    /* Storage can be disabled. */
  }
}

function safeStorageRemove(storage: Storage, key: string) {
  try {
    storage.removeItem(key);
  } catch {
    /* Storage can be disabled. */
  }
}

function locale(): Counter["locale"] {
  const language =
    typeof document === "undefined"
      ? "pt"
      : document.documentElement.lang.toLowerCase();
  if (language.startsWith("en")) return "en";
  if (language.startsWith("es")) return "es";
  return "pt";
}

function contentType(value: unknown): Counter["content_type"] {
  if (typeof value !== "string") return undefined;
  const supported = [
    "page",
    "category",
    "product",
    "material",
    "manual",
    "banner",
    "callout",
  ] as const;
  return supported.includes(value as (typeof supported)[number])
    ? (value as Counter["content_type"])
    : undefined;
}

function stableId(properties: Properties, ...keys: string[]) {
  for (const key of keys) {
    const value = properties[key];
    if (typeof value === "string" && /^[A-Za-z0-9:_-]{1,100}$/.test(value))
      return value;
  }
  return undefined;
}

function countersFor(event: string, properties: Properties): Counter[] {
  const base = { locale: locale(), count: 1 } as const;
  const itemType = contentType(
    properties.contentType ?? properties.content_type ?? properties.type,
  );
  const itemId = stableId(
    properties,
    "contentId",
    "content_id",
    "productId",
    "materialId",
    "fileId",
    "elementId",
    "bannerId",
  );
  switch (event) {
    case "page_view": {
      const pageType = properties.pageType;
      if (pageType === "product") return [];
      return [
        {
          name: "page_view",
          ...base,
          ...(itemId
            ? { content_id: itemId, content_type: "page" as const }
            : {}),
        },
      ];
    }
    case "product_view":
      return [
        {
          name: "product_view",
          ...base,
          ...(itemId
            ? { content_id: itemId, content_type: "product" as const }
            : {}),
        },
      ];
    case "material_download": {
      const materialId = stableId(
        properties,
        "materialId",
        "fileId",
        "contentId",
        "content_id",
        "assetId",
      );
      const materialKind =
        properties.materialType === "manual" ||
        properties.contentType === "manual" ||
        properties.type === "manual"
          ? ("manual" as const)
          : ("material" as const);
      return [
        {
          name: "material_download",
          ...base,
          ...(materialId
            ? { content_id: materialId, content_type: materialKind }
            : {}),
        },
      ];
    }
    case "search": {
      const events: Counter[] = [{ name: "search", ...base }];
      if (properties.resultCount === 0 || properties.hasResults === false)
        events.push({ name: "search_no_results", ...base });
      return events;
    }
    case "map_search":
    case "service_search": {
      const events: Counter[] = [{ name: "service_search", ...base }];
      if (properties.resultCount === 0 || properties.hasResults === false)
        events.push({ name: "service_search_no_results", ...base });
      return events;
    }
    case "form_submit":
      return [{ name: "form_submit", ...base }];
    case "content_click": {
      const type =
        itemType ??
        (properties.section === "hero" || properties.section === "banner"
          ? "banner"
          : "callout");
      return [
        {
          name: "content_click",
          ...base,
          ...(itemId ? { content_id: itemId, content_type: type } : {}),
        },
      ];
    }
    default:
      return [];
  }
}

function enqueue(counter: Counter) {
  const key = [
    counter.name,
    counter.locale,
    counter.content_type ?? "",
    counter.content_id ?? "",
  ].join("|");
  const current = pending.get(key);
  if (current) current.count = Math.min(1000, current.count + 1);
  else pending.set(key, counter);
  if (pending.size >= MAX_BATCH_SIZE) void flushAnalyticsEvents();
  else if (!flushTimer)
    flushTimer = setTimeout(
      () => void flushAnalyticsEvents(),
      FLUSH_INTERVAL_MS,
    );
}

function providerProperties(properties: Properties) {
  const simpleProperties = Object.fromEntries(
    Object.entries(properties).filter(
      ([, value]) =>
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean",
    ),
  );
  const sanitized = sanitizeAnalyticsProperties(
    simpleProperties as Record<string, string | number | boolean>,
  ) as Record<string, unknown>;
  const allowed = [
    "pageType",
    "contentId",
    "contentType",
    "productId",
    "materialId",
    "fileId",
    "assetId",
    "categoryId",
    "lineId",
    "blockId",
    "elementId",
    "section",
    "context",
    "source",
    "destination",
    "position",
    "resultCount",
    "hasResults",
    "materialType",
    "filter",
    "filterAction",
    "outcome",
    "searchMethod",
    "region",
    "unitId",
    "unitRegion",
    "comparisonSize",
    "department",
    "errorCode",
    "durationSeconds",
    "exitKind",
  ];
  return Object.fromEntries(
    allowed.flatMap((key) => {
      const value = sanitized[key];
      return typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
        ? [[key, value]]
        : [];
    }),
  ) as Record<string, string | number | boolean>;
}

function sendToProviders(event: string, properties: Properties) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  const safe = providerProperties(properties);
  const api = window as ProviderWindow;
  try {
    // GA4 owns page views through its config and Enhanced Measurement. Sending
    // the same App Router navigation here would duplicate those page views.
    if (event !== "page_view") api.gtag?.("event", event, safe);
  } catch {
    /* Provider failure is isolated. */
  }
  try {
    // Plausible's script handles page views and SPA history changes itself.
    // Forwarding the internal page_view here would count the first visit twice.
    if (event !== "page_view") api.plausible?.(event, { props: safe });
  } catch {
    /* Provider failure is isolated. */
  }
}

export function hasAnalyticsConsent() {
  return (
    typeof window !== "undefined" &&
    safeStorageGet(localStorage, CONSENT_KEY) === consentVersion &&
    Boolean(consentToken)
  );
}

export function setConsentVersion(version: string) {
  consentVersion = version || "1";
  if (safeStorageGet(localStorage, CONSENT_KEY) !== consentVersion)
    setAnalyticsConsent(false, consentVersion);
}

export function setAnalyticsConsent(
  enabled: boolean,
  version = consentVersion,
  token: string | null = "",
) {
  consentVersion = version || "1";
  consentToken = enabled && token ? token : "";
  if (typeof window !== "undefined") {
    if (enabled && token)
      safeStorageSet(localStorage, CONSENT_KEY, consentVersion);
    else safeStorageRemove(localStorage, CONSENT_KEY);
  }
  if (!enabled) {
    pending.clear();
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = undefined;
    safeStorageRemove(sessionStorage, "stetsom-analytics-session");
    safeStorageRemove(sessionStorage, "stetsom-analytics-activity");
    document
      .querySelectorAll("[data-stetsom-ga4], [data-stetsom-plausible]")
      .forEach((script) => script.remove());
    const api = window as ProviderWindow;
    try {
      api.gtag?.("consent", "update", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    } catch {
      /* Isolated provider failure. */
    }
    delete api.gtag;
    delete api.plausible;
  }
  window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT));
}

export function recordSiteEvent(
  event: string,
  properties: Properties = {},
  path?: string,
) {
  void path;
  if (!hasAnalyticsConsent()) return;
  for (const counter of countersFor(event, properties)) enqueue(counter);
  sendToProviders(event, properties);
}

export async function flushAnalyticsEvents() {
  if (
    typeof window === "undefined" ||
    flushInProgress ||
    !hasAnalyticsConsent() ||
    pending.size === 0
  )
    return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = undefined;
  flushInProgress = true;
  const batch = [...pending.entries()].slice(0, MAX_BATCH_SIZE);
  for (const [key] of batch) pending.delete(key);
  try {
    const body = {
      consent: true,
      consent_token: consentToken,
      catalog_version: CATALOG_VERSION,
      events: batch.map(([, value]) => value),
    };
    if (navigator.sendBeacon) {
      const sent = navigator.sendBeacon(
        "/api/bff/analytics/events",
        new Blob([JSON.stringify(body)], { type: "application/json" }),
      );
      if (!sent) throw new Error("Analytics batch was not queued");
    } else {
      const response = await fetch("/api/bff/analytics/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true,
      });
      if (!response.ok) throw new Error("Analytics batch failed");
    }
  } catch {
    if (hasAnalyticsConsent())
      for (const [key, value] of batch)
        if (!pending.has(key)) pending.set(key, value);
  } finally {
    flushInProgress = false;
    if (pending.size && hasAnalyticsConsent() && !flushTimer)
      flushTimer = setTimeout(
        () => void flushAnalyticsEvents(),
        FLUSH_INTERVAL_MS,
      );
  }
}

export async function recordPrivacyConsentChoice(
  analyticsAllowed: boolean,
  version: string,
  isCurrent: () => boolean = () => true,
): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const pendingChoice = consentChoiceQueue.then(() =>
    persistPrivacyConsentChoice(analyticsAllowed, version, isCurrent),
  );
  consentChoiceQueue = pendingChoice.then(
    () => undefined,
    () => undefined,
  );
  return pendingChoice;
}

async function persistPrivacyConsentChoice(
  analyticsAllowed: boolean,
  version: string,
  isCurrent: () => boolean,
): Promise<string | null> {
  if (typeof window === "undefined" || !isCurrent()) return null;
  const choice = `${version}:${analyticsAllowed ? "accepted" : "rejected"}`;
  if (safeStorageGet(localStorage, CHOICE_KEY) === choice) {
    if (!analyticsAllowed) return null;
    const savedToken = safeStorageGet(localStorage, CONSENT_TOKEN_KEY);
    if (hasUsableConsentToken(savedToken)) return savedToken;
    safeStorageRemove(localStorage, CONSENT_TOKEN_KEY);
  }
  let subjectId = safeStorageGet(localStorage, CONSENT_SUBJECT_KEY);
  if (!subjectId) {
    subjectId = crypto.randomUUID();
    safeStorageSet(localStorage, CONSENT_SUBJECT_KEY, subjectId);
  }
  const recordId = crypto.randomUUID();
  try {
    const response = await fetch("/api/bff/analytics/privacy/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        record_id: recordId,
        subject_id: subjectId,
        analytics_allowed: analyticsAllowed,
        consent_version: version,
      }),
    });
    if (!response.ok) throw new Error("Consent choice was not recorded");
    const result = (await response.json()) as { consent_token?: string };
    if (!isCurrent()) return null;
    safeStorageSet(localStorage, CHOICE_KEY, choice);
    if (!analyticsAllowed) {
      safeStorageRemove(localStorage, CONSENT_SUBJECT_KEY);
      safeStorageRemove(localStorage, CONSENT_TOKEN_KEY);
      return null;
    }
    const token = result.consent_token ?? null;
    if (token) safeStorageSet(localStorage, CONSENT_TOKEN_KEY, token);
    return token;
  } catch {
    safeStorageRemove(localStorage, CHOICE_KEY);
    return null;
  }
}

function hasUsableConsentToken(token: string | null): token is string {
  if (!token) return false;
  const encodedPayload = token.split(".")[1];
  if (!encodedPayload) return false;

  try {
    const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")),
    ) as { exp?: unknown };
    return (
      typeof payload.exp === "number" &&
      payload.exp * 1000 > Date.now() + CONSENT_TOKEN_RENEWAL_BUFFER_MS
    );
  } catch {
    return false;
  }
}
