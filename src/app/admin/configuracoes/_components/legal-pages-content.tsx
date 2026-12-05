"use client";

import {
  deleteApiLegalPagesId,
  getGetApiLegalPagesQueryKey,
  patchApiLegalPagesId,
  postApiLegalPages,
  useGetApiLegalPages,
} from "@/api/stetsom";
import type { I18nString, LegalPage } from "@/api/stetsom/model";
import { AdminActionDialog } from "@/app/admin/_components/crud/admin-action-dialog";
import { AdminConfirmDialog } from "@/app/admin/_components/crud/admin-confirm-dialog";
import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import { AdminLabel } from "@/app/admin/_components/crud/admin-input";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminReorderField } from "@/app/admin/_components/crud/admin-reorder-field";
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import { AdminStatusToggle } from "@/app/admin/_components/crud/admin-status-toggle";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import {
  I18N_LOCALES,
  I18nLocaleTabs,
  type I18nLocale,
} from "@/app/admin/_components/crud/i18n-locale-tabs";
import { AdminSearchInput } from "@/app/admin/_components/crud/admin-search-input";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import { Button } from "@/components/ui/button";
import { LocaleFlag, type FlagLocale } from "@/components/ui/flag-icons";
import { Input } from "@/components/ui/input";
import { LegalEditor } from "@/components/editor/legal/legal-editor";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/lib/api/error-utils";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { stripHtmlTags } from "@/lib/utils/plain-text";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import { ExternalLink, FileText, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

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
const PAGE_SIZE = 10;
const LOCALES = ["pt", "en", "es"] as const;
const compactLegal = (value: I18nString) =>
  Object.fromEntries(
    LOCALES.flatMap((locale) =>
      value[locale]?.trim() ? [[locale, value[locale].trim()]] : [],
    ),
  );
const firstTranslation = (value: Partial<I18nString>) =>
  LOCALES.map((locale) => value[locale]?.trim()).find(Boolean) ?? "";
const LOCALE_LABELS = {
  pt: "Português",
  en: "Inglês",
  es: "Espanhol",
} as const;
const FLAG_LOCALES: Record<(typeof LOCALES)[number], FlagLocale> = {
  pt: "pt-BR",
  en: "en",
  es: "es",
};

function availableLocales(item: LegalPage) {
  return item.available_locales;
}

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

export function LegalPagesContent() {
  const queryClient = useQueryClient();
  const listQuery = useGetApiLegalPages();
  const pages = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const formErrors = useApiFormErrors();
  const [draft, setDraft] = useState<Draft | null>(null);
  const orderablePages = pagesInDraftOrder(pages, draft?.orderedIds ?? null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [kind, setKind] = useState("ALL");
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getGetApiLegalPagesQueryKey() });
  const filtered = useMemo(
    () =>
      pages.filter((item) => {
        const q = search.trim().toLocaleLowerCase();
        const matchesText =
          !q ||
          [
            item.title.pt,
            item.title.en,
            item.title.es,
            item.slug.pt,
            item.slug.en,
            item.slug.es,
            item.url,
          ].some((v) => v?.toLocaleLowerCase().includes(q));
        return (
          matchesText &&
          (kind === "ALL" || item.kind === kind) &&
          (status === "ALL" ||
            (status === "PUBLISHED" ? item.published : !item.published))
        );
      }),
    [pages, search, status, kind],
  );
  const hasFilters = Boolean(
    search.trim() || status !== "ALL" || kind !== "ALL",
  );
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
      const order = d.id && d.orderedIds ? undefined : d.order;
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
      setDraft(null);
      toast.success("Configuração salva com sucesso");
    },
    onError: (err) => {
      formErrors.capture(err);
      toast.error("Erro ao salvar", {
        description: getApiErrorMessage(err, "Revise os campos destacados."),
      });
    },
  });
  const publishMutation = useMutation({
    mutationFn: ({ id, published }: { id: string; published: boolean }) =>
      patchApiLegalPagesId(id, { published }),
    onSuccess: async () => {
      await invalidate();
      toast.success("Status atualizado");
    },
    onError: (error) =>
      toast.error("Erro ao atualizar status", {
        description: getApiErrorMessage(error, "Tente novamente."),
      }),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteApiLegalPagesId(id),
    onSuccess: async () => {
      await invalidate();
      setConfirmDelete(false);
      setDraft(null);
      toast.success("Item removido");
    },
    onError: (err) =>
      toast.error("Erro ao remover", {
        description: getApiErrorMessage(err, "Tente novamente."),
      }),
  });

  function save() {
    if (!draft) return;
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

  const columns: AdminTableColumn<LegalPage>[] = [
    {
      key: "title",
      header: "Nome",
      render: (item) => (
        <div>
          <p className="font-medium">
            {firstTranslation(item.title) || item.url}
          </p>
          <p className="max-w-md truncate text-xs text-muted-foreground">
            {item.kind === "LINK"
              ? item.url
              : `/${firstTranslation(item.slug)}`}
          </p>
        </div>
      ),
    },
    {
      key: "kind",
      header: "Tipo",
      render: (item) => (
        <span className="text-muted-foreground">
          {item.kind === "LINK" ? "Link direto" : "Página legal"}
        </span>
      ),
    },
    {
      key: "locales",
      header: "Idiomas disponíveis",
      render: (item) => {
        const locales = availableLocales(item);
        return locales.length > 0 ? (
          <div className="flex items-center gap-2">
            {locales.map((locale) => (
              <span
                key={locale}
                role="img"
                aria-label={LOCALE_LABELS[locale]}
                title={LOCALE_LABELS[locale]}
                className="inline-flex size-6 items-center justify-center rounded-full border border-border bg-card"
              >
                <LocaleFlag locale={FLAG_LOCALES[locale]} />
              </span>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
    },
    {
      key: "published",
      header: "Status",
      render: (item) => (
        <div className="flex items-center gap-2">
          <AdminStatusToggle
            active={item.published}
            ariaLabel={
              (item.published ? "Despublicar " : "Publicar ") +
              (firstTranslation(item.title) || "item do rodapé")
            }
            isPending={publishMutation.isPending}
            onToggle={() =>
              publishMutation.mutate({
                id: item.id,
                published: !item.published,
              })
            }
          />
          <StatusBadge
            status={item.published ? "PUBLISHED" : "DRAFT"}
            tooltip={
              item.published
                ? "Visível no rodapé público"
                : "Não aparece no rodapé público"
            }
          />
        </div>
      ),
    },
    {
      key: "actions",
      header: "Ações",
      className: "w-28 text-right",
      render: (item) => (
        <AdminRowActions>
          <AdminRowAction onClick={() => setDraft(draftFromPage(item))}>
            Editar
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  return (
    <AdminPageLayout>
      <AdminDataTable
        columns={columns}
        data={visible}
        keyExtractor={(item) => item.id}
        isLoading={listQuery.isLoading}
        error={
          listQuery.isError
            ? "Não foi possível carregar páginas legais."
            : undefined
        }
        emptyTitle={
          hasFilters ? "Nenhum resultado encontrado" : "Nenhum item cadastrado"
        }
        emptyDescription={
          hasFilters
            ? "Ajuste a busca ou o filtro."
            : "Crie páginas legais para exibir no rodapé ou adicione links externos."
        }
        emptyIcon={FileText}
        emptyAction={
          !hasFilters ? (
            <Button onClick={() => setDraft(blank(pages.length))}>
              <Plus className="mr-2 size-4" />
              Criar primeira página
            </Button>
          ) : undefined
        }
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <AdminSearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Buscar páginas e links..."
            />
            <select
              aria-label="Filtrar por status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-card px-3 text-sm"
            >
              <option value="ALL">Todos os status</option>
              <option value="PUBLISHED">Publicados</option>
              <option value="DRAFT">Rascunhos</option>
            </select>
            <select
              aria-label="Filtrar por tipo"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-md border border-border bg-card px-3 text-sm"
            >
              <option value="ALL">Todos os tipos</option>
              <option value="PAGE">Páginas legais</option>
              <option value="LINK">Links diretos</option>
            </select>
          </div>
        }
        action={
          <Button onClick={() => setDraft(blank(pages.length))}>
            <Plus className="mr-2 size-4" />
            Adicionar item
          </Button>
        }
        pagination={{
          page,
          pageSize: PAGE_SIZE,
          total: filtered.length,
          onPageChange: setPage,
        }}
      />
      <AdminActionDialog
        open={Boolean(draft)}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) setDraft(null);
        }}
        size="xl"
        title={draft?.id ? "Editar item do rodapé" : "Adicionar item ao rodapé"}
        description="Configure uma página legal ou um link direto que será exibido no rodapé."
        cancelAction={{
          label: "Cancelar",
          onClick: () => setDraft(null),
          disabled: saveMutation.isPending,
        }}
        primaryAction={{
          label: "Salvar",
          onClick: save,
          isLoading: saveMutation.isPending,
          loadingLabel: "Salvando...",
        }}
        footerStart={
          draft?.id ? (
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="mr-2 size-4" />
              Excluir
            </Button>
          ) : undefined
        }
      >
        {draft && (
          <div className="space-y-5">
            <AdminFieldError message={formErrors.get("_form")} />
            <div className="flex items-center justify-between rounded-lg border border-border p-4">
              <div>
                <p className="text-sm font-medium">Link direto</p>
                <p className="text-xs text-muted-foreground">
                  Abre o endereço informado sem criar uma página.
                </p>
              </div>
              <Switch
                aria-label="Link direto"
                checked={draft.kind === "LINK"}
                onCheckedChange={(checked: boolean) =>
                  setDraft((d) =>
                    d ? { ...d, kind: checked ? "LINK" : "PAGE" } : d,
                  )
                }
              />
            </div>
            <section className="space-y-3 rounded-lg border border-border p-4">
              <div>
                <AdminLabel required>Idiomas disponíveis</AdminLabel>
                <p className="text-xs text-muted-foreground">
                  {draft.kind === "LINK"
                    ? "O link aparecerá nos idiomas selecionados. Informe o texto em cada um; a URL será a mesma."
                    : "A página aparecerá nos idiomas selecionados. Cada idioma exige slug, texto no rodapé e conteúdo."}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {I18N_LOCALES.map(({ id, Flag }) => {
                  const selected = draft.available_locales.includes(id);
                  const isLastSelected =
                    selected && draft.available_locales.length === 1;
                  return (
                    <label
                      key={id}
                      className="inline-flex items-center gap-2 text-sm"
                    >
                      <Switch
                        size="sm"
                        aria-label={`Disponível em ${LOCALE_LABELS[id]}`}
                        checked={selected}
                        disabled={isLastSelected}
                        onCheckedChange={(checked) => {
                          if (!checked) {
                            formErrors.clear(`title.${id}`);
                            formErrors.clear(`slug.${id}`);
                            formErrors.clear(`content.${id}`);
                          }
                          setDraft((current) => {
                            if (!current) return current;
                            const available_locales = checked
                              ? [...current.available_locales, id]
                              : current.available_locales.filter(
                                  (locale) => locale !== id,
                                );
                            return { ...current, available_locales };
                          });
                        }}
                      />
                      <Flag />
                      <span>{LOCALE_LABELS[id]}</span>
                    </label>
                  );
                })}
              </div>
              <AdminFieldError message={formErrors.get("available_locales")} />
            </section>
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
                onChange={(title) => setDraft((d) => (d ? { ...d, title } : d))}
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
                  onChange={(slug) => setDraft((d) => (d ? { ...d, slug } : d))}
                  placeholder="politica-de-privacidade"
                />
              ) : (
                <label className="space-y-1.5">
                  <AdminLabel required>URL do link</AdminLabel>
                  <Input
                    aria-label="URL do link"
                    type="url"
                    aria-invalid={Boolean(formErrors.get("url")) || undefined}
                    name="url"
                    value={draft.url}
                    onChange={(e) => {
                      formErrors.clear("url");
                      setDraft((d) => (d ? { ...d, url: e.target.value } : d));
                    }}
                    placeholder="https://exemplo.com"
                  />
                  <AdminFieldError message={formErrors.get("url")} />
                </label>
              )}
            </div>
            <p className="-mt-3 text-xs text-muted-foreground">
              {draft.kind === "LINK"
                ? "Informe o texto em cada idioma selecionado. A URL única será usada em todos."
                : "Preencha slug, texto no rodapé e conteúdo em cada idioma selecionado."}
            </p>
            {draft.kind === "PAGE" && (
              <LocalizedLegalContent
                content={draft.content}
                availableLocales={draft.available_locales}
                errors={formErrors.errors}
                onClearError={formErrors.clear}
                onChange={(locale, html) =>
                  setDraft((d) =>
                    d ? { ...d, content: { ...d.content, [locale]: html } } : d,
                  )
                }
              />
            )}
            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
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
                    setDraft((current) =>
                      current
                        ? { ...current, published: !current.published }
                        : current,
                    )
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
                    setDraft((current) =>
                      current?.id === draft.id
                        ? {
                            ...current,
                            order,
                            orderedIds: orderedPages.map((item) => item.id),
                          }
                        : current,
                    );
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
                <div className="flex flex-col justify-center rounded-lg border border-dashed border-border p-4">
                  <p className="text-sm font-medium">Posição no rodapé</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    O item será adicionado ao final. Depois de salvar, você
                    poderá escolher a posição entre os demais.
                  </p>
                </div>
              )}
            </div>
            {draft.kind === "LINK" && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <ExternalLink className="size-4" />
                Este link será aberto no endereço configurado.
              </div>
            )}
          </div>
        )}
      </AdminActionDialog>
      <AdminConfirmDialog
        open={confirmDelete}
        title={`Excluir "${draft ? firstTranslation(draft.title) || "item do rodapé" : "item do rodapé"}"?`}
        description="O item será removido do rodapé. Esta ação não pode ser desfeita."
        confirmLabel="Sim, excluir"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => draft?.id && deleteMutation.mutate(draft.id)}
        onCancel={() => setConfirmDelete(false)}
      />
    </AdminPageLayout>
  );
}
