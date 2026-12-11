"use client";
import { adminHref } from "@/lib/admin-url";

import { useGetApiLegalPages } from "@/api/stetsom";
import type { I18nString, LegalPage } from "@/api/stetsom/model";
import {
  AdminInput as Input,
  AdminLabel,
  AdminSelect,
} from "@/app/admin/_components/crud/admin-input";
import { AdminFormField } from "@/app/admin/_components/crud/admin-form-field";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminFormSkeleton } from "@/app/admin/_components/crud/admin-skeletons";
import {
  AdminFormSection,
  AdminFormSectionContent,
} from "@/app/admin/_components/crud/admin-form-section";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import {
  I18nLocaleTabs,
  type I18nLocale,
} from "@/app/admin/_components/crud/i18n-locale-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import Link from "next/link";
import { useEffect, useState } from "react";

type PrivacyCopy = {
  title: I18nString;
  description: I18nString;
  accept_all: I18nString;
  reject_optional: I18nString;
  customize: I18nString;
  preferences_title: I18nString;
  necessary_title: I18nString;
  necessary_description: I18nString;
  analytics_title: I18nString;
  analytics_description: I18nString;
  save_preferences: I18nString;
  policy_link_label: I18nString;
  terms_link_label: I18nString;
};
type PrivacySettings = {
  policy_page_ids: Record<I18nLocale, string>;
  terms_page_ids: Record<I18nLocale, string>;
  contact_email: string;
  analytics_purpose: I18nString;
  content: PrivacyCopy;
};
type LegalPageField = "policy_page_ids" | "terms_page_ids";
type LegalPageErrors = Record<
  LegalPageField,
  Partial<Record<I18nLocale, string>>
> & { contact_email?: string };

const localized = (pt: string, en: string, es: string): I18nString => ({
  pt,
  en,
  es,
});
const empty: PrivacySettings = {
  policy_page_ids: { pt: "", en: "", es: "" },
  terms_page_ids: { pt: "", en: "", es: "" },
  contact_email: "",
  analytics_purpose: localized(
    "Entender a utilização do site para melhorar páginas, catálogo, buscas e serviços.",
    "Understand how the site is used to improve pages, catalog, searches and services.",
    "Comprender el uso del sitio para mejorar páginas, catálogo, búsquedas y servicios.",
  ),
  content: {
    title: localized(
      "Privacidade e cookies",
      "Privacy and cookies",
      "Privacidad y cookies",
    ),
    description: localized(
      "Usamos cookies necessários para o site funcionar. Se você permitir, mediremos o uso do site. Você pode alterar sua escolha a qualquer momento.",
      "Necessary cookies keep this site working. If you allow it, we will measure site usage. You can change your choice at any time.",
      "Las cookies necesarias permiten el funcionamiento del sitio. Si lo permite, mediremos el uso del sitio. Puede cambiar su elección en cualquier momento.",
    ),
    accept_all: localized("Aceitar todos", "Accept all", "Aceptar todas"),
    reject_optional: localized(
      "Rejeitar cookies não necessários",
      "Reject optional cookies",
      "Rechazar cookies opcionales",
    ),
    customize: localized("Personalizar", "Customize", "Personalizar"),
    preferences_title: localized(
      "Preferências de cookies",
      "Cookie preferences",
      "Preferencias de cookies",
    ),
    necessary_title: localized(
      "Cookies necessários",
      "Necessary cookies",
      "Cookies necesarias",
    ),
    necessary_description: localized(
      "Guardam sua escolha sobre cookies para que o aviso respeite essa configuração.",
      "Remember your cookie choice so the notice can respect your settings.",
      "Guardan su elección de cookies para que el aviso respete esa configuración.",
    ),
    analytics_title: localized(
      "Medição do site",
      "Site measurement",
      "Medición del sitio",
    ),
    analytics_description: localized(
      "Ajuda a entender as páginas, buscas e recursos mais utilizados.",
      "Helps us understand the pages, searches and features used.",
      "Ayuda a entender las páginas y funciones utilizadas.",
    ),
    save_preferences: localized(
      "Salvar preferências",
      "Save preferences",
      "Guardar preferencias",
    ),
    policy_link_label: localized(
      "Política de Privacidade",
      "Privacy Policy",
      "Política de Privacidad",
    ),
    terms_link_label: localized(
      "Termos de Uso",
      "Terms of Use",
      "Términos de Uso",
    ),
  },
};

const copyFields: {
  key: keyof PrivacyCopy;
  label: string;
  multiline?: boolean;
  placeholder: I18nString;
}[] = [
  {
    key: "title",
    label: "Título do aviso",
    placeholder: localized(
      "Ex.: Privacidade e cookies",
      "E.g. Privacy and cookies",
      "P. ej., Privacidad y cookies",
    ),
  },
  {
    key: "description",
    label: "Mensagem inicial",
    multiline: true,
    placeholder: localized(
      "Explique o uso de cookies e como alterar a escolha.",
      "Explain cookie use and how to change this choice.",
      "Explique el uso de cookies y cómo cambiar la elección.",
    ),
  },
  {
    key: "accept_all",
    label: "Aceitar todos",
    placeholder: localized(
      "Ex.: Aceitar todos",
      "E.g. Accept all",
      "P. ej., Aceptar todas",
    ),
  },
  {
    key: "reject_optional",
    label: "Recusar opcionais",
    placeholder: localized(
      "Ex.: Somente necessários",
      "E.g. Necessary only",
      "P. ej., Solo necesarias",
    ),
  },
  {
    key: "customize",
    label: "Personalizar",
    placeholder: localized(
      "Ex.: Personalizar",
      "E.g. Customize",
      "P. ej., Personalizar",
    ),
  },
  {
    key: "preferences_title",
    label: "Título das preferências",
    placeholder: localized(
      "Ex.: Preferências de cookies",
      "E.g. Cookie preferences",
      "P. ej., Preferencias de cookies",
    ),
  },
  {
    key: "necessary_title",
    label: "Categoria necessária",
    placeholder: localized(
      "Ex.: Cookies necessários",
      "E.g. Necessary cookies",
      "P. ej., Cookies necesarias",
    ),
  },
  {
    key: "necessary_description",
    label: "Descrição",
    multiline: true,
    placeholder: localized(
      "Explique por que esses cookies são necessários.",
      "Explain why these cookies are necessary.",
      "Explique por qué estas cookies son necesarias.",
    ),
  },
  {
    key: "analytics_title",
    label: "Categoria de medição",
    placeholder: localized(
      "Ex.: Medição do site",
      "E.g. Site measurement",
      "P. ej., Medición del sitio",
    ),
  },
  {
    key: "analytics_description",
    label: "Descrição",
    multiline: true,
    placeholder: localized(
      "Explique quais dados de uso são medidos.",
      "Explain what usage data is measured.",
      "Explique qué datos de uso se miden.",
    ),
  },
  {
    key: "save_preferences",
    label: "Salvar preferências",
    placeholder: localized(
      "Ex.: Salvar preferências",
      "E.g. Save preferences",
      "P. ej., Guardar preferencias",
    ),
  },
  {
    key: "policy_link_label",
    label: "Link da política de privacidade",
    placeholder: localized(
      "Ex.: Política de Privacidade",
      "E.g. Privacy Policy",
      "P. ej., Política de Privacidad",
    ),
  },
  {
    key: "terms_link_label",
    label: "Link dos termos de uso",
    placeholder: localized(
      "Ex.: Termos de Uso",
      "E.g. Terms of Use",
      "P. ej., Términos de Uso",
    ),
  },
];

function isPublishedPage(page: LegalPage) {
  return page.published;
}

function LocalizedLegalPageSelect({
  id,
  label,
  required,
  value,
  pages,
  loading,
  errors,
  onChange,
}: {
  id: string;
  label: string;
  required?: boolean;
  value: Record<I18nLocale, string>;
  pages: LegalPage[];
  loading: boolean;
  errors: Partial<Record<I18nLocale, string>>;
  onChange: (locale: I18nLocale, pageId: string) => void;
}) {
  const [locale, setLocale] = useState<I18nLocale>("pt");
  const currentLocale = locale;
  const localeLabels: Record<I18nLocale, string> = {
    pt: "Português",
    en: "Inglês",
    es: "Espanhol",
  };

  return (
    <div className="space-y-2">
      <Tabs
        value={locale}
        onValueChange={(next) => setLocale(next as I18nLocale)}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <AdminLabel htmlFor={`${id}-${locale}`} required={required}>
            {label}
          </AdminLabel>
          <I18nLocaleTabs
            ariaLabel={`Idioma de ${label}`}
            value={{ pt: value.pt, en: value.en, es: value.es }}
            invalid={{
              pt: Boolean(errors.pt || (required && !value.pt)),
              en: Boolean(errors.en || (required && !value.en)),
              es: Boolean(errors.es || (required && !value.es)),
            }}
          />
        </div>
        {(["pt", "en", "es"] as const).map((tabLocale) => {
          const options = pages.filter((page) =>
            page.available_locales.includes(tabLocale),
          );
          return (
            <TabsContent key={tabLocale} value={tabLocale} keepMounted={false}>
              <AdminSelect
                id={`${id}-${tabLocale}`}
                value={value[tabLocale]}
                onChange={(event) => onChange(tabLocale, event.target.value)}
                disabled={loading}
                aria-label={`${label} — ${localeLabels[tabLocale]}`}
                aria-invalid={Boolean(
                  errors[tabLocale] || (required && !value[tabLocale]),
                )}
              >
                <option value="">
                  {options.length
                    ? "Selecione uma página legal"
                    : "Nenhuma página publicada neste idioma"}
                </option>
                {options.map((page) => (
                  <option key={page.id} value={page.id}>
                    {page.title[tabLocale] ?? page.id}
                  </option>
                ))}
              </AdminSelect>
            </TabsContent>
          );
        })}
      </Tabs>
      {errors[currentLocale] ? (
        <p role="alert" className="text-xs text-destructive">
          {errors[currentLocale]}
        </p>
      ) : (
        !value[currentLocale] &&
        required && (
          <p className="text-xs text-muted-foreground">
            Selecione uma página em {localeLabels[currentLocale]}.
          </p>
        )
      )}
    </div>
  );
}

function legalPageHref(page: LegalPage | undefined, locale: I18nLocale) {
  if (!page?.available_locales.includes(locale)) return undefined;
  if (page.kind === "LINK") return page.url ?? undefined;
  const slug = page.slug[locale];
  return slug
    ? `${locale === "pt" ? "" : `/${locale}`}/legal/${encodeURIComponent(slug)}`
    : undefined;
}

function LegalLinksPreview({
  links,
  emptyLabel,
}: {
  links: Array<{ href: string; label: string; newTab?: boolean }>;
  emptyLabel?: string;
}) {
  if (!links.length) {
    return emptyLabel ? (
      <span className="text-xs text-muted-foreground">{emptyLabel}</span>
    ) : null;
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm">
      {links.map((link, index) => (
        <span key={`${link.href}-${link.label}`} className="inline-flex gap-2">
          {index > 0 && (
            <span aria-hidden="true" className="text-muted-foreground">
              ·
            </span>
          )}
          <a
            className="text-brand underline underline-offset-2"
            href={link.href}
            {...(link.newTab
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            {link.label}
          </a>
        </span>
      ))}
    </div>
  );
}

export default function PrivacySettingsPage() {
  const { data: legalPages = [], isLoading: isLoadingPages } =
    useGetApiLegalPages();
  const [settings, setSettings] = useState<PrivacySettings>(empty);
  const [status, setStatus] = useState("Carregando configurações…");
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [previewLocale, setPreviewLocale] = useState<keyof I18nString>("pt");
  const [previewView, setPreviewView] = useState<"notice" | "preferences">(
    "notice",
  );
  const [pageErrors, setPageErrors] = useState<LegalPageErrors>({
    policy_page_ids: {},
    terms_page_ids: {},
    contact_email: undefined,
  });

  useEffect(() => {
    void fetch("/api/bff/analytics/privacy")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const value = (await response.json()) as Partial<PrivacySettings>;
        const old = value as Partial<PrivacySettings> & {
          policy_page_id?: string;
          terms_page_id?: string;
        };
        setSettings({
          ...empty,
          ...value,
          policy_page_ids: old.policy_page_ids ?? {
            pt: old.policy_page_id ?? "",
            en: "",
            es: "",
          },
          terms_page_ids: old.terms_page_ids ?? {
            pt: old.terms_page_id ?? "",
            en: "",
            es: "",
          },
          content: { ...empty.content, ...value.content },
        });
        setStatus("");
        setHasLoaded(true);
      })
      .catch(() =>
        setStatus(
          "Não foi possível carregar as configurações. Verifique sua sessão e tente novamente.",
        ),
      );
  }, [loadAttempt]);

  async function save() {
    const missingPolicyLocales = (["pt", "en", "es"] as const).filter(
      (locale) => !settings.policy_page_ids[locale],
    );
    if (!hasLoaded || saving) return;
    if (missingPolicyLocales.length > 0) {
      setStatus(
        "Selecione uma página de Política de Privacidade em cada idioma.",
      );
      return;
    }
    const contentIncomplete = copyFields.some(
      ({ key }) => !settings.content[key].pt?.trim(),
    );
    if (contentIncomplete || !settings.analytics_purpose.pt?.trim()) {
      setStatus(
        "Preencha os textos obrigatórios em português antes de salvar.",
      );
      return;
    }
    const normalize = (value: I18nString): I18nString => ({
      pt: value.pt.trim(),
      en: value.en?.trim() || value.pt.trim(),
      es: value.es?.trim() || value.pt.trim(),
    });
    setSaving(true);
    setStatus("Salvando…");
    try {
      const content = Object.fromEntries(
        Object.entries(settings.content).map(([key, value]) => [
          key,
          normalize(value),
        ]),
      );
      const response = await fetch("/api/bff/analytics/privacy", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          analytics_purpose: normalize(settings.analytics_purpose),
          content,
        }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: {
            message?: string;
            fields?: Record<string, string>;
          };
        } | null;
        const errors: LegalPageErrors = {
          policy_page_ids: {},
          terms_page_ids: {},
        };
        for (const [field, message] of Object.entries(
          payload?.error?.fields ?? {},
        )) {
          const match = /^(policy_page_ids|terms_page_ids)\.(pt|en|es)$/.exec(
            field,
          );
          if (field === "contact_email") {
            errors.contact_email = message;
            continue;
          }
          if (!match) continue;
          errors[match[1] as LegalPageField][match[2] as I18nLocale] = message;
        }
        setPageErrors(errors);
        const hasLegalPageErrors = [
          errors.policy_page_ids,
          errors.terms_page_ids,
        ].some((localeErrors) => Object.keys(localeErrors).length > 0);
        setStatus(
          errors.contact_email && hasLegalPageErrors
            ? "Revise o e-mail de contato e as páginas legais indicadas."
            : errors.contact_email
              ? "Revise o e-mail de contato informado."
              : hasLegalPageErrors
                ? "Revise as páginas legais indicadas para cada idioma."
                : (payload?.error?.message ??
                  "Não foi possível salvar as configurações. Tente novamente."),
        );
        return;
      }
      const saved = (await response.json()) as Partial<PrivacySettings>;
      setPageErrors({
        policy_page_ids: {},
        terms_page_ids: {},
        contact_email: undefined,
      });
      setSettings((current) => ({
        ...current,
        ...saved,
        content: { ...current.content, ...saved.content },
      }));
      setStatus(
        "Preferências publicadas. Visitantes podem rever ou revogar a escolha no site.",
      );
    } catch {
      setStatus(
        "Não foi possível salvar. Confira a página legal selecionada e tente novamente.",
      );
    } finally {
      setSaving(false);
    }
  }

  const publishedPages = legalPages.filter(isPublishedPage);
  const selectedPolicyPage = publishedPages.find(
    (page) => page.id === settings.policy_page_ids[previewLocale],
  );
  const selectedTermsPage = publishedPages.find(
    (page) => page.id === settings.terms_page_ids[previewLocale],
  );
  const policyHref = legalPageHref(selectedPolicyPage, previewLocale);
  const termsHref = legalPageHref(selectedTermsPage, previewLocale);
  const policyLinks = [
    ...(policyHref
      ? [
          {
            href: policyHref,
            label:
              settings.content.policy_link_label[previewLocale] ??
              (previewLocale === "en"
                ? "Privacy Policy"
                : previewLocale === "es"
                  ? "Política de Privacidad"
                  : "Política de Privacidade"),
            newTab: true,
          },
        ]
      : []),
    ...(termsHref
      ? [
          {
            href: termsHref,
            label:
              settings.content.terms_link_label[previewLocale] ??
              (previewLocale === "en"
                ? "Terms of Use"
                : previewLocale === "es"
                  ? "Términos de Uso"
                  : "Termos de Uso"),
            newTab: true,
          },
        ]
      : []),
  ];
  const privacyContactLinks = [
    ...policyLinks,
    ...(settings.contact_email
      ? [
          {
            href: `mailto:${settings.contact_email}`,
            label: settings.contact_email,
          },
        ]
      : []),
  ];
  const renderCopyField = (key: keyof PrivacyCopy) => {
    const field = copyFields.find((item) => item.key === key);
    if (!field) return null;

    return (
      <I18nInput
        key={field.key}
        label={field.label}
        value={settings.content[field.key]}
        required
        multiline={field.multiline}
        placeholder={field.placeholder}
        onChange={(value) =>
          setSettings((current) => ({
            ...current,
            content: { ...current.content, [field.key]: value },
          }))
        }
      />
    );
  };
  if (status.startsWith("Carregando")) {
    return (
      <AdminPageLayout
        footer={
          <EditorFooter
            onPrimary={() => void save()}
            primaryLabel="Salvar configurações"
            isPrimaryDisabled
          />
        }
      >
        <AdminFormSkeleton sections={5} />
      </AdminPageLayout>
    );
  }
  if (!hasLoaded) {
    return (
      <AdminPageLayout
        footer={
          <EditorFooter
            onPrimary={() => void save()}
            primaryLabel="Salvar configurações"
            isPrimaryDisabled
          />
        }
      >
        <div
          role="alert"
          className="max-w-xl rounded-lg border border-destructive/40 bg-card p-4"
        >
          <h2 className="font-medium">
            Não foi possível carregar as configurações
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tente novamente antes de editar ou salvar.
          </p>
          <button
            type="button"
            className="mt-3 rounded-md border px-3 py-2 text-sm hover:bg-muted"
            onClick={() => {
              setStatus("Carregando configurações…");
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            Tentar novamente
          </button>
        </div>
      </AdminPageLayout>
    );
  }
  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onPrimary={() => void save()}
          primaryLabel="Salvar configurações"
          isPrimaryDisabled={saving || !hasLoaded}
        />
      }
    >
      <main className="space-y-5">
        <AdminFormSection className="w-full" raw>
          <AdminFormSectionContent className="gap-4">
            <div>
              <h2 className="font-semibold">Documentos e contato</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Selecione as páginas legais por idioma e informe o canal de
                contato.
              </p>
            </div>
            <LocalizedLegalPageSelect
              id="privacy-policy-page"
              label="Política de Privacidade"
              required
              value={settings.policy_page_ids}
              pages={publishedPages}
              loading={isLoadingPages}
              errors={pageErrors.policy_page_ids}
              onChange={(locale, pageId) => {
                setSettings((current) => ({
                  ...current,
                  policy_page_ids: {
                    ...current.policy_page_ids,
                    [locale]: pageId,
                  },
                }));
                setPageErrors((current) => ({
                  ...current,
                  policy_page_ids: {
                    ...current.policy_page_ids,
                    [locale]: undefined,
                  },
                }));
              }}
            />
            <LocalizedLegalPageSelect
              id="privacy-terms-page"
              label="Termos de uso"
              value={settings.terms_page_ids}
              pages={publishedPages}
              loading={isLoadingPages}
              errors={pageErrors.terms_page_ids}
              onChange={(locale, pageId) => {
                setSettings((current) => ({
                  ...current,
                  terms_page_ids: {
                    ...current.terms_page_ids,
                    [locale]: pageId,
                  },
                }));
                setPageErrors((current) => ({
                  ...current,
                  terms_page_ids: {
                    ...current.terms_page_ids,
                    [locale]: undefined,
                  },
                }));
              }}
            />
            <AdminFormField
              label="E-mail de contato"
              htmlFor="cookie-contact-email"
              error={pageErrors.contact_email}
              errorId="cookie-contact-email-error"
            >
              <Input
                id="cookie-contact-email"
                type="email"
                maxLength={180}
                aria-invalid={Boolean(pageErrors.contact_email) || undefined}
                aria-describedby={
                  pageErrors.contact_email
                    ? "cookie-contact-email-error"
                    : undefined
                }
                name="contact_email"
                data-field-path="contact_email"
                placeholder="nome@dominio.com.br"
                value={settings.contact_email}
                onChange={(event) => {
                  setPageErrors((current) => ({
                    ...current,
                    contact_email: undefined,
                  }));
                  setSettings({
                    ...settings,
                    contact_email: event.target.value,
                  });
                }}
              />
            </AdminFormField>
            <p className="text-xs text-muted-foreground">
              Não encontrou uma página?{" "}
              <Link
                className="text-primary underline"
                href={adminHref("/admin/paginas-legais")}
              >
                Cadastre em Páginas legais
              </Link>
              .
            </p>
          </AdminFormSectionContent>
        </AdminFormSection>

        <AdminFormSection className="w-full" raw>
          <AdminFormSectionContent className="gap-4">
            <div>
              <h2 className="font-semibold">Finalidade da medição</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Explique por que a medição opcional é feita. Esse texto aparece
                nas preferências de cookies.
              </p>
            </div>
            <I18nInput
              label="Finalidade"
              value={settings.analytics_purpose}
              required
              placeholder={{
                pt: "Ex.: Entender quais páginas e recursos são mais usados.",
                en: "E.g. Understand which pages and features are used most.",
                es: "P. ej., Entender qué páginas y funciones se usan más.",
              }}
              onChange={(value) =>
                setSettings({ ...settings, analytics_purpose: value })
              }
            />
          </AdminFormSectionContent>
        </AdminFormSection>

        <AdminFormSection className="w-full" raw>
          <AdminFormSectionContent className="gap-5">
            <div>
              <h2 className="font-semibold">Aviso inicial</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Mensagem e ações exibidas na primeira visita, antes de qualquer
                medição opcional.
              </p>
            </div>
            <div className="space-y-4">
              {renderCopyField("title")}
              {renderCopyField("description")}
            </div>
            <div className="space-y-3 border-t pt-4">
              <div>
                <h3 className="text-sm font-semibold">Botões do aviso</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Aceitar e recusar devem ter o mesmo destaque visual.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderCopyField("accept_all")}
                {renderCopyField("reject_optional")}
                {renderCopyField("customize")}
              </div>
            </div>
          </AdminFormSectionContent>
        </AdminFormSection>

        <AdminFormSection className="w-full" raw>
          <AdminFormSectionContent className="gap-5">
            <div>
              <h2 className="font-semibold">Preferências de cookies</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Textos das categorias e ações exibidos ao revisar a escolha.
              </p>
            </div>
            <div className="space-y-4">
              {renderCopyField("preferences_title")}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-4 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Cookies necessários</h3>
                  {renderCopyField("necessary_title")}
                  {renderCopyField("necessary_description")}
                </div>
                <div className="space-y-4 rounded-lg border p-4">
                  <h3 className="text-sm font-semibold">Medição do site</h3>
                  {renderCopyField("analytics_title")}
                  {renderCopyField("analytics_description")}
                </div>
              </div>
            </div>
            <div className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">Ação e links</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {renderCopyField("save_preferences")}
                {renderCopyField("policy_link_label")}
                {renderCopyField("terms_link_label")}
              </div>
            </div>
          </AdminFormSectionContent>
        </AdminFormSection>

        <AdminFormSection className="w-full" raw>
          <AdminFormSectionContent className="gap-4">
            <div>
              <h2 className="font-semibold">Prévia do consentimento</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Confira o aviso e a modal antes de publicar as alterações.
              </p>
            </div>
            <details className="rounded-md border p-3">
              <summary className="cursor-pointer text-sm font-medium">
                Pré-visualizar aviso e preferências
              </summary>
              <div className="mt-3 space-y-3 border-t pt-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <AdminLabel variant="control" className="cursor-pointer">
                    Idioma da prévia
                    <AdminSelect
                      value={previewLocale}
                      onChange={(event) =>
                        setPreviewLocale(event.target.value as keyof I18nString)
                      }
                      className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="pt">Português</option>
                      <option value="en">English</option>
                      <option value="es">Español</option>
                    </AdminSelect>
                  </AdminLabel>
                  <div
                    className="inline-flex rounded-lg border bg-muted p-1"
                    aria-label="Tela da prévia"
                  >
                    <button
                      type="button"
                      aria-pressed={previewView === "notice"}
                      onClick={() => setPreviewView("notice")}
                      className="min-h-9 rounded-md px-3 text-sm aria-pressed:bg-background aria-pressed:font-medium aria-pressed:shadow-sm"
                    >
                      Aviso inicial
                    </button>
                    <button
                      type="button"
                      aria-pressed={previewView === "preferences"}
                      onClick={() => setPreviewView("preferences")}
                      className="min-h-9 rounded-md px-3 text-sm aria-pressed:bg-background aria-pressed:font-medium aria-pressed:shadow-sm"
                    >
                      Preferências
                    </button>
                  </div>
                </div>
                {previewView === "notice" ? (
                  <div className="flex min-h-72 items-end justify-center rounded-xl bg-slate-950/75 p-4 sm:min-h-80 sm:p-6">
                    <section
                      aria-label="Prévia do aviso inicial de cookies"
                      className="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
                    >
                      <div className="space-y-2 p-4 sm:p-5">
                        <h3 className="text-lg font-semibold">
                          {settings.content.title[previewLocale]}
                        </h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {settings.content.description[previewLocale]}
                        </p>
                      </div>
                      <div className="grid gap-2 border-t p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center sm:p-4">
                        <button
                          type="button"
                          disabled
                          className="min-h-11 rounded-lg border border-brand bg-brand px-4 text-sm font-semibold text-white opacity-100"
                        >
                          {settings.content.accept_all[previewLocale]}
                        </button>
                        <button
                          type="button"
                          disabled
                          className="min-h-11 rounded-lg border border-brand bg-brand px-4 text-sm font-semibold text-white opacity-100"
                        >
                          {settings.content.reject_optional[previewLocale]}
                        </button>
                        <button
                          type="button"
                          disabled
                          className="min-h-11 rounded-lg border border-border bg-muted px-4 text-sm font-medium opacity-100"
                        >
                          {settings.content.customize[previewLocale]}
                        </button>
                      </div>
                      <div className="border-t px-4 py-3 text-center text-sm sm:px-5">
                        <LegalLinksPreview
                          links={privacyContactLinks}
                          emptyLabel="Nenhum documento selecionado neste idioma."
                        />
                      </div>
                    </section>
                  </div>
                ) : (
                  <div className="flex min-h-[27rem] items-center justify-center rounded-xl bg-slate-950/75 p-3 sm:p-6">
                    <section
                      aria-label="Prévia da modal de preferências de cookies"
                      className="flex max-h-[min(37.5rem,80vh)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
                    >
                      <header className="flex items-center justify-between border-b px-4 py-3 sm:px-5">
                        <h3 className="font-semibold">
                          {settings.content.preferences_title[previewLocale]}
                        </h3>
                        <span
                          aria-hidden="true"
                          className="flex size-10 items-center justify-center rounded-md bg-muted text-xl"
                        >
                          ×
                        </span>
                      </header>
                      <div className="min-h-0 space-y-3 overflow-y-auto p-4 sm:p-5">
                        {(policyHref ||
                          termsHref ||
                          settings.contact_email) && (
                          <div className="rounded-lg border p-3">
                            <h4 className="text-sm font-semibold">
                              Documentos legais
                            </h4>
                            <div className="mt-2">
                              <LegalLinksPreview links={privacyContactLinks} />
                            </div>
                          </div>
                        )}
                        <div className="rounded-lg border bg-muted p-3">
                          <div className="flex min-h-11 items-center justify-between gap-3">
                            <span className="text-sm font-semibold">
                              {settings.content.necessary_title[previewLocale]}
                            </span>
                            <span
                              aria-label="Sempre ativo"
                              className="flex h-7 w-14 items-center justify-end rounded-full bg-slate-300 p-1"
                            >
                              <span className="size-5 rounded-full bg-white shadow-sm" />
                            </span>
                          </div>
                          <p className="border-t pt-3 text-sm text-muted-foreground">
                            {
                              settings.content.necessary_description[
                                previewLocale
                              ]
                            }
                          </p>
                        </div>
                        <div className="rounded-lg border bg-muted p-3">
                          <div className="flex min-h-11 items-center justify-between gap-3">
                            <span className="text-sm font-semibold">
                              {settings.content.analytics_title[previewLocale]}
                            </span>
                            <span
                              aria-label="Opcional"
                              className="flex h-7 w-14 items-center justify-start rounded-full bg-slate-500 p-1"
                            >
                              <span className="size-5 rounded-full bg-white shadow-sm" />
                            </span>
                          </div>
                          <p className="border-t pt-3 text-sm text-muted-foreground">
                            {
                              settings.content.analytics_description[
                                previewLocale
                              ]
                            }{" "}
                            {settings.analytics_purpose[previewLocale]}
                          </p>
                        </div>
                      </div>
                      <footer className="flex flex-wrap items-center gap-2 border-t p-4 sm:px-5">
                        <button
                          type="button"
                          disabled
                          className="min-h-11 rounded-lg border border-brand bg-brand px-4 text-sm font-semibold text-white opacity-100"
                        >
                          {settings.content.accept_all[previewLocale]}
                        </button>
                        <button
                          type="button"
                          disabled
                          className="min-h-11 rounded-lg border border-brand bg-brand px-4 text-sm font-semibold text-white opacity-100"
                        >
                          {settings.content.reject_optional[previewLocale]}
                        </button>
                        <button
                          type="button"
                          disabled
                          className="min-h-11 rounded-lg border border-border bg-muted px-4 text-sm font-medium opacity-100 sm:ml-auto"
                        >
                          {settings.content.save_preferences[previewLocale]}
                        </button>
                      </footer>
                    </section>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Prévia ilustrativa; alterações só ficam públicas depois de
                  salvar.
                </p>
              </div>
            </details>
          </AdminFormSectionContent>
        </AdminFormSection>
        {status && (
          <p role="status" className="text-sm text-muted-foreground">
            {status}
          </p>
        )}
      </main>
    </AdminPageLayout>
  );
}
