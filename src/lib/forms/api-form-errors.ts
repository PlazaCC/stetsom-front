import { useCallback, useState } from "react";
import { getApiError } from "@/lib/api/error-utils";

const I18N_LOCALES = new Set(["pt", "en", "es"]);

function focusAndScroll(path: string) {
  const [name] = path.split(".");
  const element = document.querySelector<HTMLElement>(
    `[name="${CSS.escape(path)}"], [name="${CSS.escape(name)}"], [data-field-path="${CSS.escape(path)}"]`,
  );
  element?.focus();
  element?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function focusFieldPath(path: string) {
  if (typeof document === "undefined") return;

  const element = document.querySelector<HTMLElement>(
    `[name="${CSS.escape(path)}"], [data-field-path="${CSS.escape(path)}"]`,
  );
  if (element) {
    element.focus();
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const separator = path.lastIndexOf(".");
  const fieldPath = path.slice(0, separator);
  const locale = path.slice(separator + 1);
  if (separator < 0 || !I18N_LOCALES.has(locale)) {
    focusAndScroll(path);
    return;
  }

  const field = document.querySelector<HTMLElement>(
    `[data-i18n-field-path="${CSS.escape(fieldPath)}"]`,
  );
  const localeTab = field?.querySelector<HTMLElement>(
    `[data-i18n-locale="${CSS.escape(locale)}"]`,
  );
  if (!localeTab) {
    focusAndScroll(path);
    return;
  }

  localeTab.click();
  window.setTimeout(() => focusAndScroll(path), 0);
}

export function useApiFormErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formMessage, setFormMessage] = useState<string>();

  const capture = useCallback((error: unknown) => {
    const apiError = getApiError(error);
    setErrors(apiError.fields);
    setFormMessage(
      Object.keys(apiError.fields).length === 0 ? apiError.message : undefined,
    );
    const firstPath = Object.keys(apiError.fields)[0];
    if (firstPath && typeof window !== "undefined") {
      window.setTimeout(() => focusFieldPath(firstPath), 0);
    }
    return apiError;
  }, []);

  const clear = useCallback((path?: string) => {
    if (!path) {
      setErrors({});
      setFormMessage(undefined);
      return;
    }
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(next)) {
        if (key === path || key.startsWith(`${path}.`)) delete next[key];
      }
      return next;
    });
  }, []);

  const replace = useCallback((next: Record<string, string>) => {
    setErrors(next);
    setFormMessage(undefined);
  }, []);

  const focusFirst = useCallback(() => {
    const path = Object.keys(errors)[0];
    if (!path) return;
    focusFieldPath(path);
  }, [errors]);

  return {
    errors,
    formMessage,
    capture,
    replace,
    clear,
    focusFirst,
    get: (path: string) => errors[path],
    has: (path: string) => Boolean(errors[path]),
    hasDescendant: (path: string) =>
      Object.keys(errors).some(
        (key) => key === path || key.startsWith(`${path}.`),
      ),
    firstPath: Object.keys(errors)[0],
  };
}
