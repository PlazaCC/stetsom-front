import type { PropsWithChildren, ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn(),
  mutateAsync: vi.fn(),
  invalidateQueries: vi.fn(),
  role: "ADMIN",
}));

vi.mock("@tanstack/react-query", () => ({
  useMutation: () => ({ mutateAsync: mocks.mutateAsync, isPending: false }),
  useQuery: mocks.useQuery,
  useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({
    data: {
      role: mocks.role,
      email: "admin@example.test",
      time_zone: "America/Sao_Paulo",
    },
  }),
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
    isPrimaryLoading,
  }: {
    onPrimary: () => void;
    primaryLabel: string;
    isPrimaryLoading: boolean;
  }) => (
    <button type="button" onClick={onPrimary} disabled={isPrimaryLoading}>
      {primaryLabel}
    </button>
  ),
}));

import HealthPage from "./page";

describe("Health admin page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.role = "ADMIN";
    mocks.mutateAsync.mockResolvedValue(undefined);
  });

  it("explains verified and configured states and reveals technical details", () => {
    mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) =>
      queryKey[0] === "admin-health-summary"
        ? {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: { attentionCount: 0 },
          }
        : {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: {
              checkedAt: "2026-12-06T12:00:00.000Z",
              durationMs: 42,
              checks: [
                {
                  name: "API",
                  status: "verified",
                  message: "O CMS conseguiu consultar a API.",
                  details: "Resposta HTTP 200.",
                  suggestion: undefined,
                  environmentVariables: [],
                  documentationUrl: undefined,
                  checkedAt: "2026-12-06T12:00:00.000Z",
                  durationMs: 8,
                },
                {
                  name: "Sentry",
                  status: "configured",
                  message: "O monitoramento de erros está configurado.",
                  details: "O DSN está presente.",
                  suggestion: undefined,
                  environmentVariables: ["SENTRY_DSN"],
                  documentationUrl: "https://docs.sentry.io/",
                  checkedAt: null,
                  durationMs: null,
                },
              ],
            },
          },
    );

    render(<HealthPage />);

    expect(screen.getByText("Nenhum item exige atenção")).toBeInTheDocument();
    expect(screen.getByText("Verificado")).toBeInTheDocument();
    expect(screen.getByText("Configurado")).toBeInTheDocument();
    expect(screen.getByText("O DSN está presente.")).not.toBeVisible();

    fireEvent.click(screen.getAllByText("Ver detalhes técnicos")[1]!);
    expect(screen.getByText("O DSN está presente.")).toBeVisible();
    expect(
      screen.getByText("Variáveis relacionadas: SENTRY_DSN"),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Consultar documentação técnica" }),
    ).toHaveAttribute("href", "https://docs.sentry.io/");
  });

  it("uses the API health policy instead of treating optional configuration as an alert", () => {
    mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) =>
      queryKey[0] === "admin-health-summary"
        ? {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: { attentionCount: 0 },
          }
        : {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: {
              checkedAt: "2026-12-06T12:00:00.000Z",
              durationMs: 42,
              checks: [
                {
                  name: "Monitoramento de erros",
                  status: "not_configured",
                  message: "O monitoramento de erros não está configurado.",
                  details: "O Sentry é opcional neste ambiente.",
                  checkedAt: null,
                  durationMs: null,
                },
              ],
            },
          },
    );

    render(<HealthPage />);

    expect(screen.getByText("Nenhum item exige atenção")).toBeInTheDocument();
    expect(
      screen.getByText("O monitoramento de erros não está configurado."),
    ).toBeInTheDocument();
  });

  it("presents API failures in plain language and offers a new check", () => {
    mocks.useQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      isFetching: false,
      data: undefined,
      refetch: vi.fn().mockResolvedValue({}),
    });

    render(<HealthPage />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível verificar o sistema",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Verificar novamente" }),
    );
    expect(mocks.useQuery).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: ["admin-health"] }),
    );
  });

  it("links local SMTP diagnostics to the Mailpit inbox", async () => {
    mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) =>
      queryKey[0] === "admin-health-summary"
        ? { isLoading: false, isError: false, data: { attentionCount: 0 } }
        : {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: {
              checkedAt: "2026-12-06T12:00:00.000Z",
              durationMs: 42,
              checks: [
                {
                  id: "Conexão SMTP",
                  name: "Conexão SMTP",
                  status: "failed",
                  message: "A verificação de conexão SMTP falhou.",
                  details: "Categoria: certificado ou TLS.",
                  checkedAt: "2026-12-06T12:00:00.000Z",
                  durationMs: 1100,
                  requiresAttention: true,
                  smtpDestination: {
                    provider: "mailpit",
                    host: "localhost",
                    port: 1025,
                  },
                },
              ],
            },
          },
    );

    render(<HealthPage />);

    const link = await screen.findByRole("link", {
      name: "Abrir caixa do Mailpit local",
    });
    expect(link).toHaveAttribute("href", "http://localhost:8025");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("shows the email queue, retained failures, and latest test result", () => {
    mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) =>
      queryKey[0] === "admin-health-summary"
        ? { isLoading: false, isError: false, data: { attentionCount: 0 } }
        : {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: {
              checkedAt: "2026-12-11T12:00:00.000Z",
              durationMs: 42,
              checks: [
                {
                  id: "Conexão SMTP",
                  name: "Conexão SMTP",
                  status: "verified",
                  message: "A API confirmou a conexão SMTP.",
                  details: "Conexão TLS confirmada.",
                  checkedAt: "2026-12-11T12:00:00.000Z",
                  durationMs: 1100,
                  requiresAttention: false,
                  smtpDestination: {
                    provider: "mailtrap",
                    host: "live.smtp.mailtrap.io",
                    port: 587,
                  },
                  emailDelivery: {
                    pendingCount: 2,
                    failedCount: 1,
                    lastFailure: {
                      lastErrorAt: "2026-12-11T11:00:00.000Z",
                      attempts: 3,
                      responseCode: 550,
                      errorCode: "EENVELOPE",
                      command: "RCPT TO",
                    },
                    lastTest: {
                      testedAt: "2026-12-11T11:30:00.000Z",
                      status: "failed",
                      durationMs: 800,
                      responseCode: 550,
                    },
                  },
                },
              ],
            },
          },
    );

    render(<HealthPage />);

    expect(screen.getByText("Fila e histórico de envios")).toBeInTheDocument();
    expect(
      screen.getByText(/2 e-mails pendentes · 1 falhas retidas/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/SMTP 550 · EENVELOPE · RCPT TO/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Último teste SMTP: falhou/)).toBeInTheDocument();
  });

  it("sends an SMTP test and refreshes persisted diagnostics", async () => {
    const refetch = vi.fn().mockResolvedValue({});
    mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) =>
      queryKey[0] === "admin-health-summary"
        ? { isLoading: false, isError: false, data: { attentionCount: 0 } }
        : {
            isLoading: false,
            isError: false,
            isFetching: false,
            refetch,
            data: {
              checkedAt: "2026-12-11T12:00:00.000Z",
              durationMs: 42,
              checks: [
                {
                  id: "Conexão SMTP",
                  name: "Conexão SMTP",
                  status: "verified",
                  message: "A API confirmou a conexão SMTP.",
                  details: "Conexão TLS confirmada.",
                  checkedAt: "2026-12-11T12:00:00.000Z",
                  durationMs: 1100,
                  requiresAttention: false,
                  smtpDestination: {
                    provider: "mailtrap",
                    host: "live.smtp.mailtrap.io",
                    port: 587,
                  },
                },
              ],
            },
          },
    );

    render(<HealthPage />);
    fireEvent.click(
      screen.getByRole("button", { name: "Enviar e-mail de teste" }),
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "O servidor SMTP aceitou a mensagem.",
      );
    });
    expect(refetch).toHaveBeenCalledOnce();
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["admin-health-summary"],
    });
  });

  it("shows the API error when the SMTP test cannot be submitted", async () => {
    mocks.mutateAsync.mockRejectedValue(new Error("SMTP indisponível"));
    mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) =>
      queryKey[0] === "admin-health-summary"
        ? { isLoading: false, isError: false, data: { attentionCount: 0 } }
        : {
            isLoading: false,
            isError: false,
            isFetching: false,
            refetch: vi.fn().mockResolvedValue({}),
            data: {
              checkedAt: "2026-12-11T12:00:00.000Z",
              durationMs: 42,
              checks: [
                {
                  id: "Conexão SMTP",
                  name: "Conexão SMTP",
                  status: "verified",
                  message: "A API confirmou a conexão SMTP.",
                  details: "Conexão TLS confirmada.",
                  checkedAt: "2026-12-11T12:00:00.000Z",
                  durationMs: 1100,
                  requiresAttention: false,
                  smtpDestination: {
                    provider: "mailtrap",
                    host: "live.smtp.mailtrap.io",
                    port: 587,
                  },
                },
              ],
            },
          },
    );

    render(<HealthPage />);
    fireEvent.click(
      screen.getByRole("button", { name: "Enviar e-mail de teste" }),
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Não foi possível enviar o e-mail de teste.",
      );
    });
  });

  it("shows editors the summary without requesting protected details", () => {
    mocks.role = "EDITOR";
    mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) =>
      queryKey[0] === "admin-health-summary"
        ? {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: {
              checkedAt: "2026-12-08T12:00:00.000Z",
              status: "attention",
              checksCount: 9,
              attentionCount: 2,
            },
          }
        : {
            isLoading: false,
            isError: false,
            isFetching: false,
            data: undefined,
          },
    );

    render(<HealthPage />);

    expect(screen.getByText("2 itens precisam de atenção")).toBeInTheDocument();
    expect(screen.getByText(/9 verificações/)).toBeInTheDocument();
    expect(screen.queryByText("Ver detalhes técnicos")).toBeNull();
    expect(mocks.useQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: ["admin-health"],
        enabled: false,
      }),
    );
    expect(mocks.useQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: ["admin-health-summary"],
        enabled: true,
      }),
    );
    expect(
      screen.getByRole("button", { name: "Atualizar resumo" }),
    ).toBeEnabled();
  });
});
