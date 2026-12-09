import type { PropsWithChildren, ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ role: "SUPER_ADMIN" }));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { role: auth.role } }),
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
    isPrimaryDisabled?: boolean;
  }) => (
    <button type="button" onClick={onPrimary} disabled={isPrimaryDisabled}>
      {primaryLabel}
    </button>
  ),
}));

import AnalyticsIntegrationsPage from "./page";

const settings = {
  ga4_enabled: false,
  ga4_measurement_id: "",
  plausible_enabled: false,
  plausible_domain: "",
};
const ok = (value: unknown) =>
  ({ ok: true, json: async () => value }) as Response;

describe("Analytics provider settings", () => {
  beforeEach(() => {
    auth.role = "SUPER_ADMIN";
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("loads and saves provider settings", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(ok(settings));
    fetchMock.mockResolvedValueOnce(ok(settings));
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");
    fireEvent.click(screen.getByRole("button", { name: "Salvar integrações" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Configurações salvas.",
      ),
    );
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/bff/analytics/integrations",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify(settings),
      }),
    );
  });

  it("saves only after the initial settings load", async () => {
    const loadedSettings = {
      ...settings,
      ga4_enabled: true,
      ga4_measurement_id: "G-ABC12345",
    };
    const pending = Promise.withResolvers<Response>();
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(ok(loadedSettings));
    render(<AnalyticsIntegrationsPage />);

    const saveButton = () =>
      screen.getByRole("button", { name: "Salvar integrações" });
    expect(saveButton()).toBeDisabled();
    fireEvent.click(saveButton());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    pending.resolve(ok(loadedSettings));
    await waitFor(() => expect(saveButton()).toBeEnabled());
    fireEvent.click(saveButton());
    await screen.findByText(/Configurações salvas/);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/bff/analytics/integrations",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify(loadedSettings),
      }),
    );
  });

  it("shows server validation beside the invalid field", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(ok(settings));
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: {
          message: "Revise o domínio do Plausible.",
          fields: { plausible_domain: "Informe somente o domínio." },
        },
      }),
    } as unknown as Response);
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");
    fireEvent.click(screen.getByRole("button", { name: "Salvar integrações" }));
    expect(
      await screen.findByText("Informe somente o domínio."),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Revise o domínio do Plausible.",
    );
  });

  it("accepts a normal Plausible domain with the native field pattern", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(ok(settings));
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");

    const domain = screen.getByPlaceholderText("stetsom.com.br");
    const pattern = domain.getAttribute("pattern");
    expect(pattern).toBeTruthy();
    expect(new RegExp(`^(?:${pattern})$`, "v").test("stetsom.com.br")).toBe(
      true,
    );
    expect(new RegExp(`^(?:${pattern})$`, "v").test("-stetsom.com.br")).toBe(
      false,
    );
  });

  it("accepts GA4 measurement IDs with either prefix case", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(ok(settings));
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");

    const input = screen.getByPlaceholderText("G-XXXXXXXXXX");
    const pattern = input.getAttribute("pattern");
    expect(pattern).toBeTruthy();
    const matcher = new RegExp(`^(?:${pattern})$`, "v");

    expect(matcher.test("G-ABC12345")).toBe(true);
    expect(matcher.test("g-ABC12345")).toBe(true);
    expect(matcher.test("g-1234")).toBe(false);
  });

  it("uses a safe message when the save response has no readable error", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(ok(settings));
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => {
        throw new Error("invalid response");
      },
    } as unknown as Response);
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");

    fireEvent.click(screen.getByRole("button", { name: "Salvar integrações" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Não foi possível salvar as configurações.",
    );
  });

  it("explains when integration settings cannot be loaded", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response);
    render(<AnalyticsIntegrationsPage />);

    expect(
      await screen.findByText(/Não foi possível carregar as configurações/),
    ).toHaveRole("status");
    expect(
      screen.getByRole("button", { name: "Salvar integrações" }),
    ).toBeDisabled();
  });

  it("shows provider test validation beside its field and clears it on edit", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(ok(settings));
    fetchMock.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        error: {
          message: "Revise a configuração do GA4.",
          fields: { ga4_measurement_id: "Informe um ID válido." },
        },
      }),
    } as Response);
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");

    fireEvent.click(
      screen.getByRole("button", { name: "Testar configuração" }),
    );
    expect(
      await screen.findByText("Informe um ID válido."),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Revise a configuração do GA4.",
    );

    fireEvent.change(screen.getByPlaceholderText("G-XXXXXXXXXX"), {
      target: { value: "G-ABC12345" },
    });
    expect(screen.queryByText("Informe um ID válido.")).not.toBeInTheDocument();
  });

  it("saves when the settings form is submitted", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(ok(settings));
    fetchMock.mockResolvedValueOnce(ok(settings));
    const { container } = render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");

    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        "/api/bff/analytics/integrations",
        expect.objectContaining({ method: "PUT" }),
      ),
    );
  });

  it("shows evidence returned by the provider installation check", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(
      ok({ ...settings, ga4_enabled: true, ga4_measurement_id: "G-ABC12345" }),
    );
    fetchMock.mockResolvedValueOnce(
      ok([
        {
          provider: "ga4",
          status: "verified",
          message: "O script respondeu.",
          checked_at: "2026-12-06T12:00:00.000Z",
          http_status: 200,
        },
      ]),
    );
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");
    fireEvent.click(
      screen.getByRole("button", { name: "Testar configuração" }),
    );
    expect(await screen.findByText("Verificado")).toBeInTheDocument();
    expect(screen.getByText("O script respondeu.")).toBeInTheDocument();
    expect(screen.getByText(/HTTP 200/)).toBeInTheDocument();
  });

  it("shows failed and unconfigured provider states", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(ok(settings));
    fetchMock.mockResolvedValueOnce(
      ok([
        {
          provider: "ga4",
          status: "failed",
          message: "O endpoint do GA4 não respondeu.",
          checked_at: "2026-12-06T12:00:00.000Z",
        },
        {
          provider: "plausible",
          status: "not_configured",
          message: "Informe o domínio do site.",
          checked_at: "2026-12-06T12:00:00.000Z",
          http_status: 0,
        },
      ]),
    );
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");

    fireEvent.click(
      screen.getByRole("button", { name: "Testar configuração" }),
    );

    expect(await screen.findByText("Falhou")).toBeInTheDocument();
    expect(screen.getByText("Não configurado")).toBeInTheDocument();
    expect(
      screen.getByText("O endpoint do GA4 não respondeu."),
    ).toBeInTheDocument();
    expect(screen.getByText("Informe o domínio do site.")).toBeInTheDocument();
    expect(screen.queryByText(/HTTP 0/)).not.toBeInTheDocument();
  });

  it("allows admins and super admins to edit integrations", async () => {
    auth.role = "ADMIN";
    vi.mocked(fetch).mockResolvedValueOnce(ok(settings));
    render(<AnalyticsIntegrationsPage />);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Salvar integrações" }),
      ).toBeEnabled(),
    );
    expect(
      screen.getAllByLabelText("Ativar após consentimento do visitante")[0],
    ).toBeEnabled();
  });

  it("keeps provider changes unavailable to editors", async () => {
    auth.role = "EDITOR";
    vi.mocked(fetch).mockResolvedValueOnce(ok(settings));
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Salvar integrações" }),
      ).toBeDisabled(),
    );
    expect(
      screen.getAllByLabelText("Ativar após consentimento do visitante")[0],
    ).toBeDisabled();
  });

  it("recovers after a provider test request fails", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(ok(settings));
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    render(<AnalyticsIntegrationsPage />);
    await screen.findByPlaceholderText("G-XXXXXXXXXX");
    fireEvent.click(
      screen.getByRole("button", { name: "Testar configuração" }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Não foi possível testar os provedores.",
    );
    expect(
      screen.getByRole("button", { name: "Testar configuração" }),
    ).toBeEnabled();
  });
});
