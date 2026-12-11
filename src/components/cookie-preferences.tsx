"use client";

import { useEffect, useRef } from "react";
import * as CookieConsent from "vanilla-cookieconsent";
import "vanilla-cookieconsent/dist/cookieconsent.css";
import { useLocale } from "next-intl";
import {
  recordPrivacyConsentChoice,
  recordSiteEvent,
  setAnalyticsConsent,
  setConsentVersion,
} from "@/lib/analytics";
import { isAnalyticsPreview } from "@/lib/analytics-dom";

type Locale = "pt" | "en" | "es";
type Localized = Record<Locale, string>;
type ConsentContent = {
  title: Localized;
  description: Localized;
  accept_all: Localized;
  reject_optional: Localized;
  customize: Localized;
  preferences_title: Localized;
  necessary_title: Localized;
  necessary_description: Localized;
  analytics_title: Localized;
  analytics_description: Localized;
  save_preferences: Localized;
  policy_link_label: Localized;
  terms_link_label: Localized;
};
type LegalLinks = {
  contact_email?: string;
  policy_links?: Partial<Localized>;
  policy_available_locales?: Locale[];
  terms_links?: Partial<Localized>;
  terms_available_locales?: Locale[];
};
const localized = (pt: string, en: string, es: string): Localized => ({
  pt,
  en,
  es,
});
const defaultContent: ConsentContent = {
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
};
const defaultPurpose = localized(
  "Entender a utilização do site para melhorar páginas, catálogo, buscas e serviços.",
  "Understand how the site is used to improve pages, catalog, searches and services.",
  "Comprender el uso del sitio para mejorar páginas, catálogo, búsquedas y servicios.",
);

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const escaped: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return escaped[character] ?? character;
  });
}

function safeLegalHref(href: string | undefined) {
  if (!href) return "";
  try {
    const parsed = new URL(href, window.location.origin);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.origin === window.location.origin
      ? `${parsed.pathname}${parsed.search}${parsed.hash}`
      : parsed.href;
  } catch {
    return "";
  }
}

function legalLinksMarkup(
  content: ConsentContent,
  locale: Locale,
  legalLinks: LegalLinks | undefined,
  includeContact = false,
  includePolicy = true,
) {
  const links = [
    {
      href:
        includePolicy && legalLinks?.policy_available_locales?.includes(locale)
          ? safeLegalHref(legalLinks.policy_links?.[locale])
          : "",
      label: content.policy_link_label[locale],
    },
    {
      href: legalLinks?.terms_available_locales?.includes(locale)
        ? safeLegalHref(legalLinks.terms_links?.[locale])
        : "",
      label: content.terms_link_label[locale],
    },
  ]
    .filter((link) => link.href && link.label)
    .map(
      (link) =>
        `<a class="cc__link" href="${escapeHtml(link.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>`,
    );

  if (includeContact && legalLinks?.contact_email) {
    links.push(
      `<a class="cc__link" href="mailto:${escapeHtml(legalLinks.contact_email)}">${escapeHtml(legalLinks.contact_email)}</a>`,
    );
  }

  return links.length
    ? `<span class="stetsom-cookie-consent-links">${links.join('<span aria-hidden="true"> · </span>')}</span>`
    : "";
}

function legalInformationSection(
  content: ConsentContent,
  locale: Locale,
  legalLinks: LegalLinks | undefined,
) {
  const description = legalLinksMarkup(content, locale, legalLinks, true, true);
  if (!description) return null;

  return {
    title: localized(
      "Documentos legais",
      "Legal information",
      "Documentos legales",
    )[locale],
    description,
  };
}

function preferenceSections(
  content: ConsentContent,
  locale: Locale,
  legalLinks: LegalLinks | undefined,
) {
  const legalSection = legalInformationSection(content, locale, legalLinks);
  return [
    ...(legalSection ? [legalSection] : []),
    {
      title: content.necessary_title[locale],
      description: content.necessary_description[locale],
      linkedCategory: "necessary",
    },
    {
      title: content.analytics_title[locale],
      description: content.analytics_description[locale],
      linkedCategory: "analytics",
    },
  ];
}

async function loadAnalyticsProviders(
  enabled: boolean,
  isCurrent: () => boolean = () => true,
) {
  if (!enabled || !isCurrent()) return;
  let settings: { ga4: string | null; plausible: string | null };
  try {
    const response = await fetch("/api/bff/analytics/public-settings");
    if (!response.ok) return;
    settings = (await response.json()) as {
      ga4: string | null;
      plausible: string | null;
    };
  } catch {
    return;
  }
  if (!isCurrent()) return;
  if (settings.ga4 && !document.querySelector("[data-stetsom-ga4]")) {
    const script = document.createElement("script");
    script.async = true;
    script.dataset.stetsomGa4 = "true";
    script.src =
      "https://www.googletagmanager.com/gtag/js?id=" +
      encodeURIComponent(settings.ga4);
    document.head.appendChild(script);
    const init = document.createElement("script");
    init.dataset.stetsomGa4 = "true";
    init.text =
      "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)};gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('js',new Date());gtag('config','" +
      settings.ga4.replace(/[^A-Z0-9-]/gi, "") +
      "',{allow_google_signals:false,allow_ad_personalization_signals:false});";
    document.head.appendChild(init);
  }
  if (
    settings.plausible &&
    !document.querySelector("[data-stetsom-plausible]")
  ) {
    const script = document.createElement("script");
    script.defer = true;
    script.dataset.stetsomPlausible = "true";
    script.dataset.domain = settings.plausible;
    script.src = "https://plausible.io/js/script.js";
    document.head.appendChild(script);
  }
}

function setExternalAnalyticsConsent(enabled: boolean) {
  try {
    if (enabled) {
      window.localStorage.removeItem("plausible_ignore");
    } else {
      window.localStorage.setItem("plausible_ignore", "true");
    }
  } catch {
    // Provider consent still updates when browser storage is unavailable.
  }

  const gtag = (window as Window & { gtag?: (...args: unknown[]) => void })
    .gtag;
  gtag?.("consent", "update", {
    analytics_storage: enabled ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

export function CookiePreferences() {
  const consentStarted = useRef(false);
  const locale = useLocale().slice(0, 2) as Locale;
  const localeRef = useRef(locale);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);
  useEffect(() => {
    if (consentStarted.current) {
      void CookieConsent.setLanguage(locale, true);
      return;
    }
    consentStarted.current = true;
    const startConsent = (
      content: ConsentContent,
      consentVersion: string,
      legalLinks?: LegalLinks,
    ) => {
      setConsentVersion(consentVersion);
      let initialPageTracked = false;
      const trackInitialPage = () => {
        if (initialPageTracked) return;
        initialPageTracked = true;
        const pathname = window.location.pathname;
        if (isAnalyticsPreview(pathname, window.location.search)) return;
        const contentId = document.querySelector<HTMLElement>(
          "[data-analytics-content-id]",
        )?.dataset.analyticsContentId;
        recordSiteEvent("page_view", {
          pageType: pathname.includes("/produto/")
            ? "product"
            : pathname.includes("/suporte")
              ? "support"
              : pathname.includes("/produtos")
                ? "catalog"
                : "content",
          ...(contentId ? { contentId } : {}),
        });
      };
      const applyConsentChoice = async (accepted: boolean) => {
        if (lastAppliedConsent === accepted) return;
        const revision = ++consentChoiceRevision;
        lastAppliedConsent = accepted;
        const isCurrent = () => revision === consentChoiceRevision;

        if (!accepted) {
          setAnalyticsConsent(false, consentVersion, null);
          setExternalAnalyticsConsent(false);
          await loadAnalyticsProviders(false);
          if (!isCurrent()) return;
          await recordPrivacyConsentChoice(false, consentVersion, isCurrent);
          return;
        }

        const consentToken = await recordPrivacyConsentChoice(
          true,
          consentVersion,
          isCurrent,
        );
        if (!isCurrent()) return;
        const measurementAllowed = Boolean(consentToken);
        setAnalyticsConsent(measurementAllowed, consentVersion, consentToken);
        setExternalAnalyticsConsent(measurementAllowed);
        await loadAnalyticsProviders(measurementAllowed, isCurrent);
        if (isCurrent() && measurementAllowed) trackInitialPage();
      };
      let lastAppliedConsent: boolean | null = null;
      let consentChoiceRevision = 0;
      const handleConsentChange = async ({
        cookie,
      }: {
        cookie: { categories: string[]; consentTimestamp?: string | null };
      }) => {
        // The library can notify during initialization with its default
        // necessary-only category state. That is not a visitor decision.
        if (!cookie.consentTimestamp) return;
        await applyConsentChoice(cookie.categories.includes("analytics"));
      };

      void CookieConsent.run({
        revision: Math.max(1, Number(consentVersion) || 1),
        mode: "opt-in",
        autoShow: true,
        guiOptions: {
          consentModal: {
            layout: "box wide",
            position: "bottom center",
            equalWeightButtons: true,
          },
          preferencesModal: { layout: "box" },
        },
        categories: {
          necessary: { enabled: true, readOnly: true },
          analytics: {},
        },
        onConsent: handleConsentChange,
        onChange: handleConsentChange,
        language: {
          default: localeRef.current,
          translations: {
            pt: {
              consentModal: {
                title: content.title.pt,
                description: content.description.pt,
                acceptAllBtn: content.accept_all.pt,
                acceptNecessaryBtn: content.reject_optional.pt,
                showPreferencesBtn: content.customize.pt,
                footer: legalLinksMarkup(content, "pt", legalLinks, true),
              },
              preferencesModal: {
                title: content.preferences_title.pt,
                acceptAllBtn: content.accept_all.pt,
                acceptNecessaryBtn: content.reject_optional.pt,
                savePreferencesBtn: content.save_preferences.pt,
                closeIconLabel: "Fechar",
                sections: preferenceSections(content, "pt", legalLinks),
              },
            },
            en: {
              consentModal: {
                title: content.title.en,
                description: content.description.en,
                acceptAllBtn: content.accept_all.en,
                acceptNecessaryBtn: content.reject_optional.en,
                showPreferencesBtn: content.customize.en,
                footer: legalLinksMarkup(content, "en", legalLinks, true),
              },
              preferencesModal: {
                title: content.preferences_title.en,
                acceptAllBtn: content.accept_all.en,
                acceptNecessaryBtn: content.reject_optional.en,
                savePreferencesBtn: content.save_preferences.en,
                closeIconLabel: "Close",
                sections: preferenceSections(content, "en", legalLinks),
              },
            },
            es: {
              consentModal: {
                title: content.title.es,
                description: content.description.es,
                acceptAllBtn: content.accept_all.es,
                acceptNecessaryBtn: content.reject_optional.es,
                showPreferencesBtn: content.customize.es,
                footer: legalLinksMarkup(content, "es", legalLinks, true),
              },
              preferencesModal: {
                title: content.preferences_title.es,
                acceptAllBtn: content.accept_all.es,
                acceptNecessaryBtn: content.reject_optional.es,
                savePreferencesBtn: content.save_preferences.es,
                closeIconLabel: "Cerrar",
                sections: preferenceSections(content, "es", legalLinks),
              },
            },
          },
        },
      });
    };
    void fetch("/api/bff/analytics/privacy/public")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const value = (await response.json()) as {
          consent_version?: string;
          content?: Partial<ConsentContent>;
          analytics_purpose?: Partial<Localized>;
          policy_links?: Partial<Localized>;
          policy_available_locales?: Locale[];
          terms_links?: Partial<Localized>;
          terms_available_locales?: Locale[];
          contact_email?: string;
        };
        const content = { ...defaultContent, ...value.content };
        const purpose = { ...defaultPurpose, ...value.analytics_purpose };
        content.analytics_description = {
          pt: `${content.analytics_description.pt} ${purpose.pt}`,
          en: `${content.analytics_description.en} ${purpose.en}`,
          es: `${content.analytics_description.es} ${purpose.es}`,
        };
        startConsent(content, value.consent_version ?? "1", value);
      })
      .catch(() => startConsent(defaultContent, "3"));
  }, [locale]);

  return (
    <div className="fixed bottom-3 left-3 z-40 flex items-center rounded-full border bg-background px-3 py-2 text-xs shadow">
      <button type="button" onClick={() => CookieConsent.showPreferences()}>
        {locale.startsWith("en")
          ? "Cookie preferences"
          : locale.startsWith("es")
            ? "Preferencias de cookies"
            : "Preferências de cookies"}
      </button>
    </div>
  );
}
