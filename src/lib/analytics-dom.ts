const LOCALE_PREFIX = /^\/(?:pt|en|es)(?=\/|$)/;

/** Returns a bounded destination dimension without query strings or fragments. */
export function getAnalyticsDestination(href: string, origin: string) {
  try {
    const url = new URL(href, origin);
    if (url.protocol === "mailto:") return "email";
    if (url.protocol === "tel:") return "phone";
    if (url.protocol !== "http:" && url.protocol !== "https:") return "other";
    if (url.origin !== origin) return url.hostname.slice(0, 120);
    return (url.pathname.replace(LOCALE_PREFIX, "") || "/").slice(0, 120);
  } catch {
    return "other";
  }
}

export function isAnalyticsPreview(pathname: string, search: string) {
  if (pathname.includes("/preview-pagina")) return true;
  return new URLSearchParams(search).get("preview") === "true";
}
