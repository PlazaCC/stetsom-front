"use client";

import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { AdminLabel } from "@/app/admin/_components/crud/admin-input";
import {
  I18N_LOCALES,
  type I18nLocale,
} from "@/app/admin/_components/crud/i18n-locale-tabs";
import { Switch } from "@/components/ui/switch";

const LOCALE_LABELS: Record<I18nLocale, string> = {
  pt: "Português",
  en: "Inglês",
  es: "Espanhol",
};

interface AvailableLocalesFieldProps {
  value: readonly I18nLocale[];
  onChange: (locales: I18nLocale[]) => void;
  description: string;
  error?: string;
}

export function AvailableLocalesField({
  value,
  onChange,
  description,
  error,
}: AvailableLocalesFieldProps) {
  return (
    <section className="space-y-3 rounded-lg border border-border p-4">
      <div>
        <AdminLabel required>Idiomas disponíveis</AdminLabel>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div
        className="flex flex-wrap gap-x-6 gap-y-3"
        role="group"
        aria-label="Idiomas disponíveis"
      >
        {I18N_LOCALES.map(({ id, Flag }) => {
          const selected = value.includes(id);
          const isLastSelected = selected && value.length === 1;
          const next = (checked: boolean) =>
            checked
              ? [...new Set([...value, id])]
              : value.filter((locale) => locale !== id);

          return (
            <AdminLabel key={id} variant="control" className="cursor-pointer">
              <Switch
                size="sm"
                aria-label={`Disponível em ${LOCALE_LABELS[id]}`}
                checked={selected}
                disabled={isLastSelected}
                onCheckedChange={(checked) => onChange(next(checked))}
              />
              <Flag />
              <span>{LOCALE_LABELS[id]}</span>
              {isLastSelected && (
                <span className="text-xs text-muted-foreground">
                  — pelo menos um idioma é obrigatório
                </span>
              )}
            </AdminLabel>
          );
        })}
      </div>
      <AdminFieldError message={error} />
    </section>
  );
}
