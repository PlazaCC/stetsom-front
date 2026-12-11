export const reservedAdminSegments = new Set([
  "admin",
  "api",
  "_next",
  "_vercel",
  "pt-BR",
  "pt-br",
  "en",
  "es",
  "produtos",
  "produto",
  "products",
  "product",
  "productos",
  "sobre",
  "about",
  "nosotros",
  "suporte",
  "support",
  "soporte",
  "legal",
  "figma-assets",
  "preview-produto",
  "preview-pagina",
]);

export function isAdminSlugValid(value: string): boolean {
  return (
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
    value.length >= 3 &&
    value.length <= 40 &&
    !reservedAdminSegments.has(value.toLowerCase())
  );
}

const configuredSlug = process.env.ADMIN_SLUG ?? "painel-web";
if (!isAdminSlugValid(configuredSlug)) {
  throw new Error("ADMIN_SLUG inválida ou reservada");
}

export const adminPath = `/${configuredSlug}`;

export function getAdminPath(pathname?: string): string {
  const visiblePath =
    pathname ??
    (typeof window === "undefined" ? undefined : window.location.pathname);
  const firstSegment = visiblePath?.split("/").filter(Boolean)[0];
  return firstSegment ? `/${firstSegment}` : adminPath;
}

export function adminHref(internalPath: string, pathname?: string): string {
  const activeAdminPath = getAdminPath(pathname);
  return internalPath === "/admin"
    ? activeAdminPath
    : internalPath.startsWith("/admin/")
      ? `${activeAdminPath}${internalPath.slice("/admin".length)}`
      : internalPath;
}

export function internalAdminPath(pathname: string): string {
  const activeAdminPath = getAdminPath(pathname);
  return pathname === activeAdminPath
    ? "/admin"
    : pathname.startsWith(`${activeAdminPath}/`)
      ? `/admin${pathname.slice(activeAdminPath.length)}`
      : pathname;
}
