"use client";

import type { I18nString } from "@/api/stetsom/model";
import { useId, useState } from "react";
import {
  AdminInput as Input,
  AdminLabel,
  AdminTextarea as Textarea,
} from "@/app/admin/_components/crud/admin-input";
import { Field } from "@/components/ui/field";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { AdminFieldError } from "./admin-field-error";
import {
  I18N_LOCALES,
  I18nLocaleTabs,
  type I18nLocale,
} from "./i18n-locale-tabs";

export type { I18nLocale } from "./i18n-locale-tabs";
type Locale = I18nLocale;

interface I18nInputProps {
  label?: string;
  /** Current localized value. Required locale behavior is configured separately. */
  value: I18nString | undefined;
  onChange: (value: I18nString) => void;
  required?: boolean;
  /** Locale that satisfies native required validation; `any` is validated as a group. */
  requiredLocale?: Locale | "any";
  multiline?: boolean;
  placeholder?: string | Partial<Record<Locale, string>>;
  /** Native input type for single-line fields (e.g. `url`). */
  type?: "text" | "url";
  /** Locales whose value failed validation — flags the tab and the input. */
  invalid?: Partial<Record<Locale, boolean>>;
  /** API field path prefix, e.g. `name` produces `name.pt`. */
  fieldPath?: string;
  className?: string;
  errors?: Partial<Record<Locale, string>>;
  onClearError?: (locale: Locale) => void;
  editorField?: string;
  /** Receives the input mounted for the currently active locale. */
  editorControlRef?: (
    control: HTMLInputElement | HTMLTextAreaElement | null,
  ) => void;
  /** Restrict editable tabs to the record's enabled locales. */
  availableLocales?: readonly Locale[];
}

/**
 * Single field that edits an `I18nString` ({ pt, en?, es? }) through PT/EN/ES
 * tabs. PT is the default required locale, while `any` supports form-level validation.
 * Reused across every CMS form that persists a
 * multilingual value (products, categories, templates, attributes, banners,
 * blocks). Built on shadcn `Field`, `Tabs` and `Input`/`Textarea`.
 */
export function I18nInput({
  label,
  value,
  onChange,
  required,
  requiredLocale = "pt",
  multiline,
  placeholder,
  type = "text",
  invalid,
  fieldPath,
  className,
  errors,
  onClearError,
  editorField,
  editorControlRef,
  availableLocales = I18N_LOCALES.map(({ id }) => id),
}: I18nInputProps) {
  const [selectedLocale, setSelectedLocale] = useState<Locale>("pt");
  const active = availableLocales.includes(selectedLocale)
    ? selectedLocale
    : (availableLocales[0] ?? "pt");
  const inputId = useId();
  const current: I18nString = value ?? { pt: "" };

  function set(locale: Locale, text: string) {
    const next: I18nString = { ...current, pt: current.pt ?? "" };
    if (locale === "pt") next.pt = text;
    else next[locale] = text || undefined;
    onChange(next);
  }

  return (
    <Field
      className={className}
      data-editor-field={editorField}
      data-i18n-field-path={fieldPath}
    >
      <Tabs
        value={active}
        onValueChange={(v) => {
          const next = v as Locale;
          setSelectedLocale(next);
        }}
        className="gap-1.5"
      >
        <div className="flex items-end gap-2">
          {label && (
            <AdminLabel
              htmlFor={`${inputId}-${active}`}
              className="mb-0"
              required={required}
            >
              {label}
            </AdminLabel>
          )}
          <I18nLocaleTabs
            value={current}
            invalid={invalid}
            errors={errors}
            ariaLabel={label ? `Idioma de ${label}` : "Idioma do campo"}
            locales={availableLocales}
          />
        </div>

        {/* Only the active panel is mounted (keepMounted={false}). Keeping
            inactive fields mounted previously produced a full-width off-screen
            box that expanded the document's horizontal scroll. */}
        {I18N_LOCALES.filter(({ id }) => availableLocales.includes(id)).map(
          (loc) => {
            const fieldValue =
              (loc.id === "pt" ? current.pt : current[loc.id]) ?? "";
            const localePlaceholder =
              typeof placeholder === "string"
                ? placeholder
                : placeholder?.[loc.id];
            const isInvalid = Boolean(invalid?.[loc.id] || errors?.[loc.id]);
            return (
              <TabsContent key={loc.id} value={loc.id} keepMounted={false}>
                {multiline ? (
                  <Textarea
                    id={`${inputId}-${loc.id}`}
                    className="min-h-24"
                    data-editor-focus={editorField ? "true" : undefined}
                    ref={editorControlRef}
                    required={required && requiredLocale === loc.id}
                    aria-invalid={isInvalid || undefined}
                    aria-describedby={
                      errors?.[loc.id]
                        ? `${fieldPath ?? label ?? "field"}.${loc.id}-error`
                        : undefined
                    }
                    name={fieldPath ? `${fieldPath}.${loc.id}` : undefined}
                    placeholder={localePlaceholder}
                    value={fieldValue}
                    onChange={(e) => {
                      onClearError?.(loc.id);
                      set(loc.id, e.target.value);
                    }}
                  />
                ) : (
                  <Input
                    id={`${inputId}-${loc.id}`}
                    type={type}
                    data-editor-focus={editorField ? "true" : undefined}
                    ref={editorControlRef}
                    required={required && requiredLocale === loc.id}
                    aria-invalid={isInvalid || undefined}
                    aria-describedby={
                      errors?.[loc.id]
                        ? `${fieldPath ?? label ?? "field"}.${loc.id}-error`
                        : undefined
                    }
                    name={fieldPath ? `${fieldPath}.${loc.id}` : undefined}
                    placeholder={localePlaceholder}
                    value={fieldValue}
                    onChange={(e) => {
                      onClearError?.(loc.id);
                      set(loc.id, e.target.value);
                    }}
                  />
                )}
                <AdminFieldError
                  id={`${fieldPath ?? label ?? "field"}.${loc.id}-error`}
                  message={errors?.[loc.id]}
                />
              </TabsContent>
            );
          },
        )}
      </Tabs>
    </Field>
  );
}
