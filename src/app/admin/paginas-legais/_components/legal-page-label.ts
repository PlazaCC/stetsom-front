import type { I18nString } from "@/api/stetsom/model";

export const firstTranslation = (value: Partial<I18nString>) =>
  (["pt", "en", "es"] as const)
    .map((locale) => value[locale]?.trim())
    .find(Boolean) ?? "";
