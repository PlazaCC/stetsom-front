import type { PropsWithChildren, ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ useQuery: vi.fn(), role: "ADMIN" }));

vi.mock("@tanstack/react-query", () => ({
  useQuery: mocks.useQuery,
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({
    data: { role: mocks.role, time_zone: "America/Sao_Paulo" },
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
