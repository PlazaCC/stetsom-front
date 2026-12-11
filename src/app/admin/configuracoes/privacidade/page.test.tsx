import type { PropsWithChildren, ReactNode } from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ useGetApiLegalPages: vi.fn() }));

vi.mock("@/api/stetsom", () => ({
  useGetApiLegalPages: mocks.useGetApiLegalPages,
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    children,
    footer,
  }: PropsWithChildren<{ footer?: ReactNode }>) => (
    <div>
      {children}
      {footer}
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onPrimary,
    primaryLabel,
    isPrimaryDisabled,
  }: {
    onPrimary: () => void;
    primaryLabel: string;
    isPrimaryDisabled: boolean;
  }) => (
    <button type="button" onClick={onPrimary} disabled={isPrimaryDisabled}>
      {primaryLabel}
    </button>
  ),
}));
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { pt?: string };
    onChange: (value: { pt: string }) => void;
  }) => (
    <label>
      {label}
      <input
        aria-label={label}
        value={value.pt ?? ""}
        onChange={(event) => onChange({ pt: event.target.value })}
      />
    </label>
  ),
}));

import PrivacySettingsPage from "./page";

describe("Privacy settings page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useGetApiLegalPages.mockReturnValue({
      data: [
        {
          id: "published-policy",
          published: true,
          kind: "PAGE",
          url: null,
          available_locales: ["pt", "en", "es"],
          slug: { pt: "privacidade", en: "privacy", es: "privacidad" },
          title: {
            pt: "Política publicada",
            en: "Published policy",
            es: "Política publicada",
          },
        },
        {
          id: "draft-policy",
          published: false,
          kind: "PAGE",
          url: null,
          available_locales: ["pt"],
          slug: { pt: "rascunho" },
          title: { pt: "Rascunho legal" },
        },
      ],
      isLoading: false,
    });
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("only offers published legal pages and previews the localized notice", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        policy_page_ids: {
          pt: "published-policy",
          en: "published-policy",
          es: "",
        },
      }),
    } as Response);

    render(<PrivacySettingsPage />);

    await waitFor(() =>
      expect(
        screen.queryByText("Carregando configurações…"),
      ).not.toBeInTheDocument(),
    );
    const policySelect = screen.getByRole("combobox", {
      name: /Política de Privacidade — Português/,
    });
    expect(policySelect).toHaveDisplayValue("Política publicada");
    expect(screen.getByText("Termos de uso")).toBeInTheDocument();
    expect(screen.queryByText("Termos de uso (opcional)")).toBeNull();
    expect(
      screen.queryByRole("option", { name: "Rascunho legal" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Pré-visualizar aviso e preferências"));
    expect(screen.getByText("Privacidade e cookies")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Idioma da prévia"), {
      target: { value: "en" },
    });
    expect(screen.getByText("Privacy and cookies")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Cadastre em Páginas legais" }),
    ).toHaveAttribute("href", "/painel-web/paginas-legais");
  });

  it("validates the legal policy selection and publishes normalized settings", async () => {
    const fetchMock = vi.mocked(fetch);
    const stored = {
      policy_page_ids: {
        pt: "published-policy",
        en: "published-policy",
        es: "published-policy",
      },
      terms_page_ids: { pt: "", en: "", es: "" },
      contact_email: "privacy@example.test",
      analytics_purpose: { pt: "Finalidade", en: "Purpose", es: "Finalidad" },
      content: {
        title: { pt: "Privacidade", en: "Privacy", es: "Privacidad" },
        description: { pt: "Explicação", en: "Description", es: "Explicación" },
        accept_all: { pt: "Aceitar", en: "Accept", es: "Aceptar" },
        reject_optional: {
          pt: "Necessários",
          en: "Necessary",
          es: "Necesarias",
        },
        customize: { pt: "Personalizar", en: "Customize", es: "Personalizar" },
        preferences_title: {
          pt: "Preferências",
          en: "Preferences",
          es: "Preferencias",
        },
        necessary_title: {
          pt: "Necessários",
          en: "Necessary",
          es: "Necesarias",
        },
        necessary_description: {
          pt: "Essencial",
          en: "Essential",
          es: "Esencial",
        },
        analytics_title: { pt: "Medição", en: "Measurement", es: "Medición" },
        analytics_description: { pt: "Uso", en: "Usage", es: "Uso" },
        save_preferences: { pt: "Salvar", en: "Save", es: "Guardar" },
      },
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => stored,
    } as Response);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => stored,
    } as Response);

    render(<PrivacySettingsPage />);
    await waitFor(() =>
      expect(
        screen.queryByText("Carregando configurações…"),
      ).not.toBeInTheDocument(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar configurações" }),
    );

    expect(
      await screen.findByText(
        "Preferências publicadas. Visitantes podem rever ou revogar a escolha no site.",
      ),
    ).toHaveAttribute("role", "status");
    const putCall = fetchMock.mock.calls[1];
    expect(putCall?.[0]).toBe("/api/bff/analytics/privacy");
    expect(
      (JSON.parse(String(putCall?.[1]?.body)) as typeof stored).policy_page_ids,
    ).toEqual({
      pt: "published-policy",
      en: "published-policy",
      es: "published-policy",
    });
    expect(
      (JSON.parse(String(putCall?.[1]?.body)) as typeof stored).content.title,
    ).toEqual(stored.content.title);
  });

  it("shows API validation on the locale tab associated with the field error", async () => {
    const fetchMock = vi.mocked(fetch);
    const stored = {
      policy_page_ids: {
        pt: "published-policy",
        en: "published-policy",
        es: "published-policy",
      },
      terms_page_ids: { pt: "", en: "", es: "" },
      contact_email: "",
      analytics_purpose: { pt: "Finalidade", en: "Purpose", es: "Finalidad" },
      content: {
        title: { pt: "Privacidade", en: "Privacy", es: "Privacidad" },
        description: { pt: "Explicação", en: "Description", es: "Explicación" },
        accept_all: { pt: "Aceitar", en: "Accept", es: "Aceptar" },
        reject_optional: {
          pt: "Necessários",
          en: "Necessary",
          es: "Necesarias",
        },
        customize: { pt: "Personalizar", en: "Customize", es: "Personalizar" },
        preferences_title: {
          pt: "Preferências",
          en: "Preferences",
          es: "Preferencias",
        },
        necessary_title: {
          pt: "Necessários",
          en: "Necessary",
          es: "Necesarias",
        },
        necessary_description: {
          pt: "Essencial",
          en: "Essential",
          es: "Esencial",
        },
        analytics_title: { pt: "Medição", en: "Measurement", es: "Medición" },
        analytics_description: { pt: "Uso", en: "Usage", es: "Uso" },
        save_preferences: { pt: "Salvar", en: "Save", es: "Guardar" },
      },
    };
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => stored,
    } as Response);
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: {
          message: "Selecione uma página publicada para cada idioma.",
          fields: {
            "policy_page_ids.es":
              "Selecione uma página publicada disponível neste idioma.",
          },
        },
      }),
    } as Response);

    render(<PrivacySettingsPage />);
    await waitFor(() =>
      expect(
        screen.queryByText("Carregando configurações…"),
      ).not.toBeInTheDocument(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar configurações" }),
    );

    expect(
      await screen.findByText(
        "Revise as páginas legais indicadas para cada idioma.",
      ),
    ).toBeInTheDocument();
    const policyTabs = screen.getByRole("tablist", {
      name: "Idioma de Política de Privacidade",
    });
    fireEvent.click(within(policyTabs).getByRole("tab", { name: /ES/ }));
    expect(
      await screen.findByText(
        "Selecione uma página publicada disponível neste idioma.",
      ),
    ).toHaveAttribute("role", "alert");
  });

  it("shows a contact email message for contact email validation errors", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        policy_page_ids: {
          pt: "published-policy",
          en: "published-policy",
          es: "published-policy",
        },
      }),
    } as Response);
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: {
          message: "Informe um e-mail válido.",
          fields: { contact_email: "Informe um e-mail válido." },
        },
      }),
    } as Response);

    render(<PrivacySettingsPage />);
    await waitFor(() =>
      expect(
        screen.queryByText("Carregando configurações…"),
      ).not.toBeInTheDocument(),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar configurações" }),
    );

    expect(
      await screen.findByText("Revise o e-mail de contato informado."),
    ).toHaveAttribute("role", "status");
    expect(screen.getByText("Informe um e-mail válido.")).toHaveAttribute(
      "role",
      "alert",
    );
    expect(
      screen.queryByText(
        "Revise as páginas legais indicadas para cada idioma.",
      ),
    ).not.toBeInTheDocument();
  });
});
