"use client";

import type { I18nString } from "@/api/stetsom/model";
import { Tabs } from "@/components/ui/tabs";
import { createContext, useContext, useMemo, useState } from "react";
import { I18nLocaleTabs, type I18nLocale } from "./i18n-locale-tabs";

const LocaleContext = createContext<I18nLocale | undefined>(undefined);

export function useI18nLocaleGroupLocale() {
  return useContext(LocaleContext);
}

/** One locale selector for fields that belong to the same translation task. */
export function I18nLocaleGroup({
  values,
  errors,
  children,
}: {
  values: I18nString[];
  errors?: Partial<Record<I18nLocale, string>>;
  children: React.ReactNode;
}) {
  const [locale, setLocale] = useState<I18nLocale>("pt");
  const completeness = useMemo<I18nString>(
    () => ({
      pt: values.every((value) => Boolean(value.pt?.trim())) ? "ok" : "",
      en: values.every((value) => Boolean(value.en?.trim())) ? "ok" : "",
      es: values.every((value) => Boolean(value.es?.trim())) ? "ok" : "",
    }),
    [values],
  );

  return (
    <LocaleContext.Provider value={locale}>
      <div className="flex flex-col gap-3">
        <Tabs
          value={locale}
          onValueChange={(value) => setLocale(value as I18nLocale)}
        >
          <I18nLocaleTabs value={completeness} errors={errors} />
        </Tabs>
        {children}
      </div>
    </LocaleContext.Provider>
  );
}
