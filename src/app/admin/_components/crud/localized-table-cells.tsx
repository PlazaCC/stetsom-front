import type { I18nString } from "@/api/stetsom/model";
import { I18N_LOCALES, type I18nLocale } from "./i18n-locale-tabs";
import { LocaleFlag, type FlagLocale } from "@/components/ui/flag-icons";
import { toApiLocale } from "@/i18n/locale";

const FLAG_LOCALE: Record<I18nLocale, FlagLocale> = {
  pt: "pt-BR",
  en: "en",
  es: "es",
};

const LOCALE_NAMES: Record<I18nLocale, string> = {
  pt: "Português",
  en: "Inglês",
  es: "Espanhol",
};

export function localizedName(value: I18nString): string {
  return I18N_LOCALES.map(({ id }) => value[id]?.trim()).find(Boolean) ?? "—";
}

export function populatedLocales(value: I18nString): I18nLocale[] {
  return I18N_LOCALES.filter(({ id }) => Boolean(value[id]?.trim())).map(
    ({ id }) => id,
  );
}

export function LocalizedNameCell({ value }: { value: I18nString }) {
  return (
    <span className="font-medium text-foreground">{localizedName(value)}</span>
  );
}

export function LocaleFlagsCell({
  locales,
  emptyMeansAll = false,
}: {
  locales: readonly string[];
  emptyMeansAll?: boolean;
}) {
  const selected = locales.length
    ? [...new Set(locales.map(toApiLocale))]
    : emptyMeansAll
      ? I18N_LOCALES.map(({ id }) => id)
      : [];
  const labels = selected.map((locale) => LOCALE_NAMES[locale]);

  return (
    <span
      role="img"
      aria-label={
        labels.length ? `Idiomas: ${labels.join(", ")}` : "Sem traduções"
      }
      className="inline-flex items-center gap-1.5"
    >
      {selected.map((locale) => (
        <span key={locale} title={LOCALE_NAMES[locale]}>
          <LocaleFlag locale={FLAG_LOCALE[locale]} />
        </span>
      ))}
      {!selected.length && <span aria-hidden>—</span>}
    </span>
  );
}
