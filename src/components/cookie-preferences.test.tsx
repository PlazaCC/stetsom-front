import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  run: vi.fn(),
  locale: vi.fn(() => "pt-BR"),
  getCookie: vi.fn(() => ({ consentTimestamp: null, categories: [] })),
  showPreferences: vi.fn(),
  setLanguage: vi.fn(async () => true),
  recordConsent: vi.fn(),
  setAnalyticsConsent: vi.fn(),
  setConsentVersion: vi.fn(),
  recordSiteEvent: vi.fn(),
  resolveConsent: undefined as ((value: null) => void) | undefined,
}));

vi.mock("vanilla-cookieconsent", () => ({
  run: mocks.run,
  getCookie: mocks.getCookie,
  showPreferences: mocks.showPreferences,
  setLanguage: mocks.setLanguage,
}));
vi.mock("next-intl", () => ({ useLocale: mocks.locale }));
vi.mock("@/lib/analytics", () => ({
  recordPrivacyConsentChoice: mocks.recordConsent,
  recordSiteEvent: mocks.recordSiteEvent,
  setAnalyticsConsent: mocks.setAnalyticsConsent,
  setConsentVersion: mocks.setConsentVersion,
}));

import { CookiePreferences } from "./cookie-preferences";

describe("cookie consent revocation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.locale.mockReturnValue("pt-BR");
    mocks.resolveConsent = undefined;
    mocks.recordConsent.mockImplementation(
      () =>
        new Promise((resolve) => {
          mocks.resolveConsent = resolve;
        }),
    );
    mocks.run.mockResolvedValue(undefined);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ consent_version: "3" }, { status: 200 }),
      ),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("disables local measurement before waiting for the API to record revocation", async () => {
    render(<CookiePreferences />);
    await waitFor(() => expect(mocks.run).toHaveBeenCalledOnce());
    const options = mocks.run.mock.calls[0]?.[0] as {
      onChange: (value: {
        cookie: { categories: string[]; consentTimestamp: string };
      }) => Promise<void>;
    };

    const pendingUpdate = options.onChange({
      cookie: { categories: [], consentTimestamp: new Date().toISOString() },
    });

    expect(mocks.setAnalyticsConsent).toHaveBeenCalledWith(false, "3", null);
    await waitFor(() =>
      expect(mocks.recordConsent).toHaveBeenCalledWith(
        false,
        "3",
        expect.any(Function),
      ),
    );
    expect(mocks.resolveConsent).toBeDefined();
    mocks.resolveConsent?.(null);
    await pendingUpdate;
  });

  it("initializes the consent dialog only once under React Strict Mode", async () => {
    render(
      <StrictMode>
        <CookiePreferences />
      </StrictMode>,
    );

    await waitFor(() => expect(mocks.run).toHaveBeenCalledOnce());
    expect(mocks.run).toHaveBeenCalledOnce();
  });

  it("does not record an implicit rejection before the visitor decides", async () => {
    render(<CookiePreferences />);
    await waitFor(() => expect(mocks.run).toHaveBeenCalledOnce());
    const options = mocks.run.mock.calls[0]?.[0] as {
      onConsent: (value: {
        cookie: { categories: string[]; consentTimestamp?: string | null };
      }) => Promise<void>;
    };

    await options.onConsent({
      cookie: { categories: [], consentTimestamp: null },
    });

    expect(mocks.recordConsent).not.toHaveBeenCalled();
    expect(mocks.setAnalyticsConsent).not.toHaveBeenCalled();
  });

  it("starts own and external measurement only after a localized acceptance", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(
        Response.json({
          consent_version: "7",
          contact_email: "privacidade@stetsom.com.br",
          policy_links: {
            pt: "https://legal.example.test/privacy",
            en: "https://legal.example.test/privacy",
          },
          policy_available_locales: ["pt", "en"],
          terms_links: {
            pt: "/legal/termos-de-uso",
            en: "/en/legal/terms-of-use",
          },
          terms_available_locales: ["pt", "en"],
          content: {
            title: { pt: "Aviso de privacidade" },
            accept_all: { pt: "Aceitar tudo" },
            policy_link_label: { pt: "Nossa política", en: "Our policy" },
            terms_link_label: { pt: "Nossos termos", en: "Our terms" },
          },
          analytics_purpose: { pt: "Aprimorar o site." },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ ga4: "G-ABC12345", plausible: null }),
      );
    mocks.recordConsent.mockResolvedValueOnce("consented-token");

    render(
      <div data-analytics-content-id="cms-page:home-1">
        <CookiePreferences />
      </div>,
    );
    await waitFor(() => expect(mocks.run).toHaveBeenCalledOnce());

    const options = mocks.run.mock.calls[0]?.[0] as {
      revision: number;
      language: {
        translations: {
          pt: {
            consentModal: {
              title: string;
              acceptAllBtn: string;
              footer: string;
            };
            preferencesModal: {
              sections: Array<{
                title?: string;
                description?: string;
                linkedCategory?: string;
              }>;
            };
          };
          en: {
            preferencesModal: {
              sections: Array<{
                title?: string;
                description?: string;
                linkedCategory?: string;
              }>;
            };
          };
        };
      };
      onConsent: (value: {
        cookie: { categories: string[]; consentTimestamp: string };
      }) => Promise<void>;
      autoShow: boolean;
    };
    expect(options.revision).toBe(7);
    expect(options.language.translations.pt.consentModal).toMatchObject({
      title: "Aviso de privacidade",
      acceptAllBtn: "Aceitar tudo",
    });
    expect(options.autoShow).toBe(true);
    expect(options.language.translations.pt.consentModal.footer).toContain(
      'href="https://legal.example.test/privacy" target="_blank" rel="noopener noreferrer"',
    );
    expect(options.language.translations.pt.consentModal.footer).toContain(
      'href="/legal/termos-de-uso" target="_blank" rel="noopener noreferrer"',
    );
    expect(options.language.translations.pt.consentModal.footer).toContain(
      '<span class="stetsom-cookie-consent-links">',
    );
    expect(options.language.translations.pt.consentModal.footer).toContain(
      "Nossos termos",
    );
    expect(options.language.translations.pt.consentModal.footer).toContain(
      'href="mailto:privacidade@stetsom.com.br"',
    );
    expect(options.language.translations.pt.consentModal.footer).toContain(
      ">privacidade@stetsom.com.br</a>",
    );
    expect(options.language.translations.pt.consentModal.footer).not.toContain(
      "Contato de privacidade:",
    );
    const portugueseSections =
      options.language.translations.pt.preferencesModal.sections;
    expect(portugueseSections[0]).toMatchObject({
      title: "Documentos legais",
      description: expect.stringContaining(
        'href="/legal/termos-de-uso" target="_blank" rel="noopener noreferrer"',
      ),
    });
    expect(portugueseSections[0]?.description).toContain(
      'href="https://legal.example.test/privacy"',
    );
    expect(portugueseSections[0]?.description).toContain(
      'href="mailto:privacidade@stetsom.com.br"',
    );
    expect(portugueseSections[0]?.description).toContain(
      ">privacidade@stetsom.com.br</a>",
    );
    expect(portugueseSections[0]?.description).toContain("Nossos termos");
    expect(
      portugueseSections.slice(1).map(({ linkedCategory }) => linkedCategory),
    ).toEqual(["necessary", "analytics"]);
    expect(
      options.language.translations.en.preferencesModal.sections[0],
    ).toMatchObject({
      title: "Legal information",
      description: expect.stringContaining(
        'href="/en/legal/terms-of-use" target="_blank" rel="noopener noreferrer"',
      ),
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("link", { name: "Privacidade" })).toBeNull();
    await options.onConsent({
      cookie: {
        categories: ["necessary", "analytics"],
        consentTimestamp: new Date().toISOString(),
      },
    });

    expect(mocks.recordConsent).toHaveBeenCalledWith(
      true,
      "7",
      expect.any(Function),
    );
    expect(mocks.setAnalyticsConsent).toHaveBeenCalledWith(
      true,
      "7",
      "consented-token",
    );
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/bff/analytics/public-settings",
    );
    expect(document.querySelector("[data-stetsom-ga4]")).not.toBeNull();
    const gaInitializer = document.querySelector<HTMLScriptElement>(
      "script[data-stetsom-ga4]:not([src])",
    );
    expect(gaInitializer?.text).toContain(
      "gtag('consent','default',{analytics_storage:'denied'",
    );
    expect(gaInitializer?.text).toContain(
      "gtag('consent','update',{analytics_storage:'granted'",
    );
    expect(gaInitializer?.text).toContain(
      "gtag('config','G-ABC12345',{allow_google_signals:false,allow_ad_personalization_signals:false})",
    );
    expect(gaInitializer?.text).not.toContain("send_page_view:false");
    expect(document.querySelector("[data-stetsom-plausible]")).toBeNull();
    expect(mocks.recordSiteEvent).toHaveBeenCalledWith(
      "page_view",
      expect.objectContaining({
        pageType: "content",
        contentId: "cms-page:home-1",
      }),
    );
  });

  it("ignores an acceptance response that arrives after a newer rejection", async () => {
    let resolveAcceptance: ((value: string | null) => void) | undefined;
    mocks.recordConsent
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveAcceptance = resolve;
          }),
      )
      .mockResolvedValueOnce(null);

    render(<CookiePreferences />);
    await waitFor(() => expect(mocks.run).toHaveBeenCalledOnce());
    const options = mocks.run.mock.calls[0]?.[0] as {
      onChange: (value: {
        cookie: { categories: string[]; consentTimestamp: string };
      }) => Promise<void>;
    };
    const accepted = options.onChange({
      cookie: {
        categories: ["analytics"],
        consentTimestamp: "2026-12-08T12:00:00.000Z",
      },
    });
    await waitFor(() => expect(resolveAcceptance).toBeDefined());

    await options.onChange({
      cookie: {
        categories: [],
        consentTimestamp: "2026-12-08T12:01:00.000Z",
      },
    });
    resolveAcceptance?.("stale-consent-token");
    await accepted;

    expect(mocks.setAnalyticsConsent).toHaveBeenCalledWith(false, "3", null);
    expect(mocks.setAnalyticsConsent).not.toHaveBeenCalledWith(
      true,
      "3",
      "stale-consent-token",
    );
    expect(mocks.recordSiteEvent).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("loads Plausible only after consent without a broken inline initializer", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({ consent_version: "4" }, { status: 200 }),
        )
        .mockResolvedValueOnce(
          Response.json({ ga4: null, plausible: "www.stetsom.com.br" }),
        ),
    );
    mocks.recordConsent.mockResolvedValueOnce("consented-token");

    render(<CookiePreferences />);
    await waitFor(() => expect(mocks.run).toHaveBeenCalledOnce());
    expect(document.querySelector("[data-stetsom-plausible]")).toBeNull();

    const options = mocks.run.mock.calls[0]?.[0] as {
      onConsent: (value: {
        cookie: { categories: string[]; consentTimestamp: string };
      }) => Promise<void>;
    };
    await options.onConsent({
      cookie: {
        categories: ["necessary", "analytics"],
        consentTimestamp: new Date().toISOString(),
      },
    });

    const script = document.querySelector<HTMLScriptElement>(
      "script[data-stetsom-plausible]",
    );
    expect(script).toHaveAttribute("src", "https://plausible.io/js/script.js");
    expect(script).toHaveAttribute("data-domain", "www.stetsom.com.br");
    expect(script).toHaveAttribute("defer");
    expect(
      document.querySelector("script[data-stetsom-plausible]:not([src])"),
    ).toBeNull();
  });

  it("hides legal links that are not available in the visitor language", async () => {
    mocks.locale.mockReturnValue("es-ES");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          consent_version: "2",
          policy_links: { pt: "/legal/privacidade", en: "/en/legal/privacy" },
          policy_available_locales: ["pt", "en"],
          terms_links: {
            pt: "https://legal.example.test/terms",
            en: "https://legal.example.test/terms",
          },
          terms_available_locales: ["pt", "en"],
        }),
      ),
    );

    render(<CookiePreferences />);
    await waitFor(() => expect(mocks.run).toHaveBeenCalledOnce());

    const options = mocks.run.mock.calls[0]?.[0] as {
      language: {
        translations: {
          es: {
            consentModal: { footer: string };
            preferencesModal: { sections: Array<{ linkedCategory?: string }> };
          };
        };
      };
    };
    expect(options.language.translations.es.consentModal.footer).toBe("");
    expect(
      options.language.translations.es.preferencesModal.sections.map(
        ({ linkedCategory }) => linkedCategory,
      ),
    ).toEqual(["necessary", "analytics"]);
  });
});
