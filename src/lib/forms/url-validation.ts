interface UrlValidationOptions {
  allowRelative?: boolean;
  required?: boolean;
}

/** Matches the API's HTTPS URL contract, with explicit opt-in for CMS routes. */
export function getUrlValidationError(
  value: string,
  { allowRelative = false, required = false }: UrlValidationOptions = {},
): string | undefined {
  const normalized = value.trim();
  if (!normalized) return required ? "Informe uma URL." : undefined;

  if (
    allowRelative &&
    normalized.startsWith("/") &&
    !normalized.startsWith("//")
  ) {
    return undefined;
  }

  try {
    if (new URL(normalized).protocol === "https:") return undefined;
  } catch {
    // An absolute URL is required unless the field explicitly allows routes.
  }

  return "Informe uma URL HTTPS válida, começando com https://.";
}
