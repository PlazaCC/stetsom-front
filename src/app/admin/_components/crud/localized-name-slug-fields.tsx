"use client";

import type { I18nString } from "@/api/stetsom/model";
import type { Dispatch, SetStateAction } from "react";
import { I18nInput, type I18nLocale } from "./i18n-input";
import { I18nLocaleGroup } from "./i18n-locale-group";

type LocaleErrors = Partial<Record<I18nLocale, string>>;
type IdentityDraft = { name: I18nString; slug: I18nString };
type FormErrors = {
  get: (path: string) => string | undefined;
  clear: (path?: string) => void;
};

interface LocalizedNameSlugFieldsProps<T extends IdentityDraft> {
  draft: T;
  setDraft: Dispatch<SetStateAction<T>>;
  formErrors: FormErrors;
  slugPlaceholder?: string;
  guidance?: string;
}

/** Shared localized identity fields: one locale selector for a name and slug. */
export function LocalizedNameSlugFields<T extends IdentityDraft>({
  draft,
  setDraft,
  formErrors,
  slugPlaceholder,
  guidance,
}: LocalizedNameSlugFieldsProps<T>) {
  const nameErrors: LocaleErrors = {
    pt: formErrors.get("name.pt"),
    en: formErrors.get("name.en"),
    es: formErrors.get("name.es"),
  };
  const slugErrors: LocaleErrors = {
    pt: formErrors.get("slug.pt"),
    en: formErrors.get("slug.en"),
    es: formErrors.get("slug.es"),
  };

  return (
    <I18nLocaleGroup
      values={[draft.name, draft.slug]}
      errors={{
        pt: nameErrors?.pt ?? slugErrors?.pt,
        en: nameErrors?.en ?? slugErrors?.en,
        es: nameErrors?.es ?? slugErrors?.es,
      }}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <I18nInput
          label="Nome"
          required
          value={draft.name}
          onChange={(name) => {
            formErrors.clear("name");
            setDraft((current) => ({ ...current, name }));
          }}
          fieldPath="name"
          errors={nameErrors}
          onClearError={(locale) => formErrors.clear(`name.${locale}`)}
        />
        <I18nInput
          label="Path público"
          value={draft.slug}
          onChange={(slug) => {
            formErrors.clear("slug");
            setDraft((current) => ({ ...current, slug }));
          }}
          fieldPath="slug"
          errors={slugErrors}
          onClearError={(locale) => formErrors.clear(`slug.${locale}`)}
          placeholder={slugPlaceholder}
        />
      </div>
      {guidance ? (
        <p className="text-xs text-muted-foreground">{guidance}</p>
      ) : null}
    </I18nLocaleGroup>
  );
}
