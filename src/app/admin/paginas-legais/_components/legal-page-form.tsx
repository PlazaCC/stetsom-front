"use client";
import { adminHref } from "@/lib/admin-url";

import {
  deleteApiLegalPagesId,
  getGetApiLegalPagesQueryKey,
  patchApiLegalPagesId,
  postApiLegalPages,
} from "@/api/stetsom";
import type { I18nString, LegalPage } from "@/api/stetsom/model";
import { AvailableLocalesField } from "@/app/admin/_components/crud/available-locales-field";
import { AdminLabel } from "@/app/admin/_components/crud/admin-input";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import {
  AdminFormSection,
  AdminFormSectionContent,
} from "@/app/admin/_components/crud/admin-form-section";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminReorderField } from "@/app/admin/_components/crud/admin-reorder-field";
import { AdminStatusToggle } from "@/app/admin/_components/crud/admin-status-toggle";
import { AdminUrlField } from "@/app/admin/_components/crud/admin-url-field";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import {
  I18N_LOCALES,
  I18nLocaleTabs,
  type I18nLocale,
} from "@/app/admin/_components/crud/i18n-locale-tabs";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import { LegalEditor } from "@/components/editor/legal/legal-editor";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { stripHtmlTags } from "@/lib/utils/plain-text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import { useState } from "react";
import { toast } from "sonner";

import { useRouter } from "next/navigation";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { firstTranslation } from "./legal-page-label";

type Draft = {
  id: string | null;
  kind: "PAGE" | "LINK";
  url: string;
  slug: I18nString;
  available_locales: I18nLocale[];
  title: I18nString;
  content: Record<"pt" | "en" | "es", string>;
  published: boolean;
  order: number;
  orderedIds: string[] | null;
};

const blank = (order: number): Draft => ({
  id: null,
  kind: "PAGE",
  url: "",
  slug: { pt: "" },
  available_locales: ["pt"],
  title: { pt: "" },
  content: { pt: "", en: "", es: "" },
  published: false,
  order,
  orderedIds: null,
});
const sanitize = (html: string) =>
  DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
const LOCALES = ["pt", "en", "es"] as const;
const compactLegal = (value: I18nString) =>
  Object.fromEntries(
    LOCALES.flatMap((locale) =>
      value[locale]?.trim() ? [[locale, value[locale].trim()]] : [],
    ),
  );
function pagesInDraftOrder(pages: LegalPage[], orderedIds: string[] | null) {
  if (!orderedIds) return pages;
  const positions = new Map(orderedIds.map((id, index) => [id, index]));
  return [...pages].sort(
    (a, b) =>
      (positions.get(a.id) ?? pages.indexOf(a)) -
      (positions.get(b.id) ?? pages.indexOf(b)),
  );
}

function LocalizedLegalContent({
  content,
  availableLocales,
  onChange,
  errors,
  onClearError,
}: {
  content: Draft["content"];
  availableLocales: I18nLocale[];
  onChange: (locale: "pt" | "en" | "es", value: string) => void;
  errors: Record<string, string>;
  onClearError: (path: string) => void;
}) {
  const [locale, setLocale] = useState<I18nLocale>("pt");
  const activeLocale = availableLocales.includes(locale)
    ? locale
    : (availableLocales[0] ?? "pt");
  const localeValue: I18nString = {
    pt: stripHtmlTags(content.pt),
    en: stripHtmlTags(content.en),
    es: stripHtmlTags(content.es),
  };
  return (
    <Tabs
      value={activeLocale}
      onValueChange={(value) => setLocale(value as I18nLocale)}
    >
      <div className="flex items-end justify-between gap-3">
        <AdminLabel required>Conteúdo</AdminLabel>
        <I18nLocaleTabs
          value={localeValue}
          locales={availableLocales}
          errors={{
            pt: errors["content.pt"],
            en: errors["content.en"],
            es: errors["content.es"],
          }}
        />
      </div>
      {I18N_LOCALES.filter(({ id }) => availableLocales.includes(id)).map(
        ({ id }) => (
          <TabsContent key={id} value={id}>
            <div data-field-path={`content.${id}`}>
              <LegalEditor
                key={id}
                initialHTML={content[id]}
                onChange={(html) => {
                  onClearError(`content.${id}`);
                  onChange(id, html);
                }}
              />
            </div>
            <AdminFieldError message={errors[`content.${id}`]} />
          </TabsContent>
        ),
      )}
    </Tabs>
  );
}

function draftFromPage(page: LegalPage): Draft {
  return {
    id: page.id,
    kind: page.kind,
    url: page.url ?? "",
    slug: { pt: page.slug.pt ?? "", en: page.slug.en, es: page.slug.es },
    available_locales: page.available_locales,
    title: { pt: page.title.pt ?? "", en: page.title.en, es: page.title.es },
    content: {
      pt: page.content?.pt ?? "",
      en: page.content?.en ?? "",
      es: page.content?.es ?? "",
    },
    published: page.published,
    order: page.order,
    orderedIds: null,
  };
}

export function LegalPageForm({
  item,
  pages,
}: {
  item?: LegalPage;
  pages: LegalPage[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const adminToast = useAdminToast();
  const formErrors = useApiFormErrors();
  const [draft, setDraft] = useState(() =>
    item ? draftFromPage(item) : blank(pages.length),
  );
  const orderablePages = pagesInDraftOrder(pages, draft.orderedIds);
  const backToList = () => router.push(adminHref("/admin/paginas-legais"));
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getGetApiLegalPagesQueryKey() });

  const saveMutation = useMutation({
    mutationFn: async (d: Draft) => {
      const title = compactLegal(d.title);
      const slug = compactLegal(d.slug);
      const content = Object.fromEntries(
        LOCALES.flatMap((locale) =>
          stripHtmlTags(d.content[locale]).trim()
            ? [[locale, sanitize(d.content[locale])]]
            : [],
        ),
      );
      const order =
        d.id && d.orderedIds ? undefined : d.id ? d.order : pages.length;
      const body =
        d.kind === "LINK"
          ? {
              kind: d.kind,
              url: d.url.trim(),
              available_locales: d.available_locales,
              title,
              ...(Object.keys(slug).length > 0 && { slug }),
              ...(Object.keys(content).length > 0 && { content }),
              order,
              published: d.published,
            }
          : {
              kind: d.kind,
              available_locales: d.available_locales,
              slug,
              title,
              content,
              order,
              published: d.published,
            };
      const saved = d.id
        ? await patchApiLegalPagesId(d.id, body)
        : await postApiLegalPages(body);
      if (d.id && d.orderedIds) {
        const orderChanges = d.orderedIds.flatMap((id, order) => {
          const item = pages.find((page) => page.id === id);
          return item && item.order !== order ? [{ id, order }] : [];
        });
        await Promise.all(
          orderChanges.map(({ id, order }) =>
            patchApiLegalPagesId(id, { order }),
          ),
        );
      }
      return saved;
    },
    onSuccess: async () => {
      formErrors.clear();
      await invalidate();
      backToList();
      toast.success("Configuração salva com sucesso");
    },
    onError: (err) => {
      formErrors.capture(err);
      adminToast.apiError(err, "Revise os campos destacados.");
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteApiLegalPagesId(id),
    onSuccess: async () => {
      await invalidate();
      backToList();
      toast.success("Item removido");
    },
    onError: (error) =>
      adminToast.apiError(error, "Não foi possível remover o item."),
  });

  async function deleteItem() {
    if (!draft.id) return;
    try {
      await deleteMutation.mutateAsync(draft.id);
    } catch {
      // The mutation reports the error through the shared toast.
    }
  }

  function save() {
    formErrors.clear();
    const errors: Record<string, string> = {};
    if (draft.available_locales.length === 0)
      errors.available_locales = "Selecione ao menos um idioma disponível.";
    if (draft.kind === "LINK") {
      try {
        const parsed = new URL(draft.url);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
      } catch {
        errors.url = "Informe uma URL válida (http ou https).";
      }
      for (const locale of draft.available_locales)
        if (!draft.title[locale]?.trim())
          errors[`title.${locale}`] =
            "Informe o texto no rodapé deste idioma disponível.";
    } else {
      for (const locale of draft.available_locales) {
        if (!draft.slug[locale]?.trim())
          errors[`slug.${locale}`] = "Informe o slug deste idioma disponível.";
        if (!draft.title[locale]?.trim())
          errors[`title.${locale}`] =
            "Informe o texto no rodapé deste idioma disponível.";
        if (!stripHtmlTags(draft.content[locale]).trim())
          errors[`content.${locale}`] =
            "Informe o conteúdo deste idioma disponível.";
      }
    }
    if (Object.keys(errors).length) {
      formErrors.replace(errors);
      const messages = [...new Set(Object.values(errors))];
      toast.error("Revise os campos destacados", {
        description: messages.join("\n"),
      });
      return;
    }
    saveMutation.mutate(draft);
  }

  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onBack={backToList}
          onPrimary={save}
          primaryLabel={draft.id ? "Salvar alterações" : "Criar item"}
          isPrimaryLoading={saveMutation.isPending}
          isPrimaryDisabled={deleteMutation.isPending}
          deleteAction={
            draft.id
              ? {
                  label: "Excluir item",
                  confirmTitle: `Excluir "${firstTranslation(draft.title) || "item do rodapé"}"?`,
                  confirmDescription:
                    "O item será removido do rodapé. Esta ação não pode ser desfeita.",
                  onConfirm: deleteItem,
                  isLoading: deleteMutation.isPending,
                }
              : undefined
          }
        />
      }
    >
      <div className="flex min-w-0 flex-col gap-5">
        <AdminFieldError
          message={formErrors.formMessage ?? formErrors.get("_form")}
        />
        <AdminFormSection raw title="Informações do item">
          <AdminFormSectionContent>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Link direto</p>
                <p className="text-xs text-muted-foreground">
                  Abre um endereço externo a partir do rodapé.
                </p>
              </div>
              <Switch
                aria-label="Link direto"
                checked={draft.kind === "LINK"}
                onCheckedChange={(checked: boolean) =>
                  setDraft((d) => ({ ...d, kind: checked ? "LINK" : "PAGE" }))
                }
              />
            </div>
            <AvailableLocalesField
              value={draft.available_locales}
              description={
                draft.kind === "LINK"
                  ? "O link aparecerá nos idiomas selecionados. Informe o texto em cada um; a URL será a mesma."
                  : "A página aparecerá nos idiomas selecionados. Cada idioma exige slug, texto no rodapé e conteúdo."
              }
              error={formErrors.get("available_locales")}
              onChange={(available_locales) => {
                for (const id of draft.available_locales.filter(
                  (locale) => !available_locales.includes(locale),
                )) {
                  formErrors.clear(`title.${id}`);
                  formErrors.clear(`slug.${id}`);
                  formErrors.clear(`content.${id}`);
                }
                setDraft((current) => ({ ...current, available_locales }));
              }}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <I18nInput
                label="Texto no rodapé"
                required
                requiredLocale="any"
                availableLocales={draft.available_locales}
                value={draft.title}
                fieldPath="title"
                errors={{
                  pt: formErrors.get("title.pt"),
                  en: formErrors.get("title.en"),
                  es: formErrors.get("title.es"),
                }}
                onClearError={(locale) => formErrors.clear(`title.${locale}`)}
                onChange={(title) => setDraft((d) => ({ ...d, title }))}
                placeholder="Política de Privacidade"
              />
              {draft.kind === "PAGE" ? (
                <I18nInput
                  label="Slug (URL)"
                  required
                  requiredLocale="any"
                  availableLocales={draft.available_locales}
                  value={draft.slug}
                  fieldPath="slug"
                  errors={{
                    pt: formErrors.get("slug.pt"),
                    en: formErrors.get("slug.en"),
                    es: formErrors.get("slug.es"),
                  }}
                  onClearError={(locale) => formErrors.clear(`slug.${locale}`)}
                  onChange={(slug) => setDraft((d) => ({ ...d, slug }))}
                  placeholder="politica-de-privacidade"
                />
              ) : (
                <AdminUrlField
                  label="URL do link"
                  required
                  value={draft.url}
                  error={formErrors.get("url")}
                  onClearError={() => formErrors.clear("url")}
                  name="url"
                  fieldPath="url"
                  onChange={(url) => setDraft((d) => ({ ...d, url }))}
                  placeholder="https://exemplo.com"
                />
              )}
            </div>
          </AdminFormSectionContent>
        </AdminFormSection>
        {draft.kind === "PAGE" && (
          <AdminFormSection raw title="Conteúdo da página">
            <AdminFormSectionContent>
              <LocalizedLegalContent
                content={draft.content}
                availableLocales={draft.available_locales}
                errors={formErrors.errors}
                onClearError={formErrors.clear}
                onChange={(locale, html) =>
                  setDraft((d) => ({
                    ...d,
                    content: { ...d.content, [locale]: html },
                  }))
                }
              />
            </AdminFormSectionContent>
          </AdminFormSection>
        )}
        <AdminFormSection raw title="Publicação no rodapé">
          <AdminFormSectionContent className="grid gap-4 lg:grid-cols-2">
            <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  {draft.published ? "Publicado" : "Rascunho"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {draft.published
                    ? "Este item está visível no rodapé público."
                    : "Ative para exibir este item no rodapé público."}
                </p>
                <StatusBadge
                  status={draft.published ? "PUBLISHED" : "DRAFT"}
                  tooltip={
                    draft.published
                      ? "Visível no rodapé público"
                      : "Não aparece no rodapé público"
                  }
                />
              </div>
              <AdminStatusToggle
                active={draft.published}
                ariaLabel={
                  draft.published
                    ? "Despublicar item do rodapé"
                    : "Publicar item no rodapé"
                }
                onToggle={() =>
                  setDraft((current) => ({
                    ...current,
                    published: !current.published,
                  }))
                }
              />
            </div>
            {draft.id ? (
              <AdminReorderField
                label="Posição no rodapé"
                description="Escolha a posição deste item em relação aos demais."
                dialogTitle="Alterar posição no rodapé"
                dialogDescription="Arraste o item destacado ou use as setas para mudar sua posição."
                items={orderablePages}
                currentItemId={draft.id}
                getId={(item) => item.id}
                onChange={(orderedPages) => {
                  const order = orderedPages.findIndex(
                    (item) => item.id === draft.id,
                  );
                  if (order < 0) return;
                  setDraft((current) => ({
                    ...current,
                    order,
                    orderedIds: orderedPages.map((item) => item.id),
                  }));
                }}
                renderItem={(item, { isCurrent }) => (
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {firstTranslation(item.title) || item.url}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.kind === "LINK"
                          ? item.url
                          : "/" + firstTranslation(item.slug)}
                      </p>
                    </div>
                    {isCurrent && (
                      <StatusBadge
                        status="ACTIVE"
                        label="Este item"
                        tooltip="Item cuja posição está sendo alterada"
                      />
                    )}
                  </div>
                )}
              />
            ) : (
              <div className="flex flex-col justify-center px-4 py-2">
                <p className="text-sm font-medium">Posição no rodapé</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  O item entra no final da lista. Altere a posição após salvar.
                </p>
              </div>
            )}
          </AdminFormSectionContent>
        </AdminFormSection>
      </div>
    </AdminPageLayout>
  );
}
