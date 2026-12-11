import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  messages: [] as never[],
  departmentSummary: [] as {
    department: string;
    total: number;
    unread: number;
  }[],
  messageQuery: {} as Record<string, unknown>,
  total: undefined as number | undefined,
  config: {
    data: undefined as unknown,
    isPending: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  },
  patch: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
  getGetApiMessagesQueryKey: () => ["messages"],
  getGetApiMessagesDepartmentSummaryQueryKey: () => ["department-summary"],
  patchApiMessagesId: mocks.patch,
  useGetApiMessages: (params: Record<string, unknown>) => {
    mocks.messageQuery = params;
    return {
      data: {
        items: mocks.messages,
        total: mocks.total ?? mocks.messages.length,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  },
  useGetApiMessagesDepartmentSummary: () => ({
    data: mocks.departmentSummary,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGetApiConfig: () => mocks.config,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => unknown;
    onSuccess?: () => unknown;
  }) => ({
    mutate: async (value: unknown, callbacks?: { onError?: () => void }) => {
      try {
        await options.mutationFn(value as never);
        await options.onSuccess?.();
      } catch {
        callbacks?.onError?.();
      }
    },
  }),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({ children }: React.PropsWithChildren) => (
    <main>{children}</main>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-action-bar", () => ({
  AdminActionBar: ({ children }: React.PropsWithChildren) => (
    <nav>{children}</nav>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-drawer", () => ({
  AdminDrawer: ({
    open,
    title,
    children,
    onClose,
  }: React.PropsWithChildren<{
    open: boolean;
    title: string;
    onClose: () => void;
  }>) =>
    open ? (
      <aside role="dialog" aria-label={title}>
        {children}
        <button onClick={onClose}>Fechar mensagem</button>
      </aside>
    ) : null,
}));
vi.mock("@/app/admin/_components/crud/admin-data-table", () => ({
  AdminDataTable: ({
    columns,
    data,
    action,
    toolbar,
    pagination,
    error,
    emptyTitle,
    emptyDescription,
  }: {
    columns: { key: string; render?: (row: never) => React.ReactNode }[];
    data: never[];
    action: React.ReactNode;
    toolbar?: React.ReactNode;
    pagination?: { onPageChange: (page: number) => void };
    error?: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
  }) => (
    <section>
      {action}
      {toolbar}
      {pagination && (
        <button onClick={() => pagination.onPageChange(2)}>Página 2</button>
      )}
      {error ??
        (data.length ? (
          data.map((row, index) => (
            <article key={index}>
              {columns.map((column) => (
                <div key={column.key}>{column.render?.(row)}</div>
              ))}
            </article>
          ))
        ) : (
          <div>
            <h2>{emptyTitle}</h2>
            <p>{emptyDescription}</p>
          </div>
        ))}
    </section>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-row-actions", () => ({
  AdminRowActions: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  AdminRowAction: ({
    children,
    onClick,
  }: React.PropsWithChildren<{ onClick: () => void }>) => (
    <button onClick={onClick}>{children}</button>
  ),
}));
vi.mock("@/app/admin/_components/crud/status-badge", () => ({
  StatusBadge: ({ label, status }: { label: string; status: string }) => (
    <span data-status={status}>{label}</span>
  ),
}));
vi.mock("./department-routing-modal", () => ({
  DepartmentRoutingModal: ({
    initialDepartments,
    onClose,
  }: {
    initialDepartments: { slug: string }[];
    onClose: () => void;
  }) => (
    <div role="dialog" aria-label="Encaminhamento">
      {initialDepartments.length} departamentos
      <button onClick={onClose}>Fechar encaminhamento</button>
    </div>
  ),
}));

import { MensagensContent } from "./mensagens-content";

const message = (patch: Record<string, unknown> = {}) => ({
  id: "msg-1",
  name: "Marina",
  email: "marina@example.com",
  phone: "11999990000",
  department: "vendas",
  subject: "Dúvida de produto",
  message: "Gostaria de mais informações",
  created_at: "2026-05-12T12:00:00.000Z",
  is_read: false,
  ...patch,
});

describe("MensagensContent", () => {
  it("returns to a valid page when a refresh shrinks the result set", () => {
    mocks.total = 21;
    const view = render(<MensagensContent activeTab="contatos" />);
    fireEvent.click(screen.getByRole("button", { name: "Página 2" }));
    expect(mocks.messageQuery.offset).toBe(20);

    mocks.total = 20;
    view.rerender(<MensagensContent activeTab="contatos" />);
    expect(mocks.messageQuery.offset).toBe(0);
  });

  beforeEach(() => {
    mocks.messages = [message()] as never[];
    mocks.departmentSummary = [{ department: "vendas", total: 1, unread: 1 }];
    mocks.messageQuery = {};
    mocks.total = undefined;
    mocks.config = {
      data: {
        contact_departments: [{ slug: "vendas", label: { pt: "Vendas" } }],
      },
      isPending: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn().mockResolvedValue({ isSuccess: true }),
    };
    mocks.patch.mockReset().mockResolvedValue({});
    mocks.invalidate.mockReset().mockResolvedValue(undefined);
  });

  it("opens unread contact details, marks the message read and provides a reply link", async () => {
    render(<MensagensContent activeTab="contatos" />);
    expect(screen.getByText(/1 não lidas/)).toBeInTheDocument();
    expect(
      screen.getByText("Vendas", { selector: "span" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver mensagem" }));
    expect(screen.getByRole("dialog", { name: "Mensagem" })).toHaveTextContent(
      "Gostaria de mais informações",
    );
    expect(
      screen.getByRole("link", { name: "Responder por e-mail" }),
    ).toHaveAttribute(
      "href",
      "mailto:marina@example.com?subject=Re: D%C3%BAvida%20de%20produto",
    );
    await waitFor(() => expect(mocks.patch).toHaveBeenCalledWith("msg-1"));
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["messages"] });
  });

  it("builds department totals from configured departments and opens routing settings", async () => {
    mocks.messages = [
      message(),
      message({ id: "msg-2", is_read: true }),
      message({ id: "msg-3", department: "suporte", is_read: true }),
    ] as never[];
    mocks.departmentSummary = [
      { department: "vendas", total: 2, unread: 1 },
      { department: "suporte", total: 1, unread: 0 },
    ];
    render(<MensagensContent activeTab="departamentos" />);
    expect(
      screen.getByText("Vendas", { selector: "span" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2", { selector: "span" })).toBeInTheDocument();
    expect(
      screen.getByText("suporte", { selector: "span" }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Configurar encaminhamento" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Encaminhamento" }),
    ).toHaveTextContent("1 departamentos");
  });

  it("falls back to message departments and reverts optimistic read state after a failed update", async () => {
    mocks.config = {
      data: undefined,
      isPending: false,
      isFetching: false,
      isError: true,
      refetch: vi.fn().mockResolvedValue({ isSuccess: false }),
    };
    mocks.patch.mockRejectedValue(new Error("offline"));
    const { rerender } = render(<MensagensContent activeTab="departamentos" />);
    expect(screen.getByText("vendas")).toBeInTheDocument();
    rerender(<MensagensContent activeTab="contatos" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Configurar encaminhamento" }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os departamentos.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Ver mensagem" }));
    await waitFor(() =>
      expect(
        screen.getByText("1 resultados · 1 não lidas"),
      ).toBeInTheDocument(),
    );
  });

  it("opens routing after fetching configuration and closes the message drawer", async () => {
    mocks.config = {
      data: undefined,
      isPending: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn().mockResolvedValue({ isSuccess: true }),
    };
    render(<MensagensContent activeTab="contatos" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Configurar encaminhamento" }),
    );
    await waitFor(() => expect(mocks.config.refetch).toHaveBeenCalled());
    expect(
      screen.getByRole("dialog", { name: "Encaminhamento" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver mensagem" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar mensagem" }));
    expect(
      screen.queryByRole("dialog", { name: "Mensagem" }),
    ).not.toBeInTheDocument();
  });

  it("sends search, department and read filters to the paginated messages query", () => {
    render(<MensagensContent activeTab="contatos" />);

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Buscar mensagens" }),
      {
        target: { value: "rádio" },
      },
    );
    fireEvent.change(screen.getByLabelText("Filtrar por departamento"), {
      target: { value: "vendas" },
    });
    fireEvent.change(screen.getByLabelText("Filtrar por leitura"), {
      target: { value: "unread" },
    });

    expect(mocks.messageQuery).toMatchObject({
      limit: 20,
      offset: 0,
      search: "rádio",
      department: "vendas",
      is_read: false,
    });
  });

  it("searches and filters departments using complete aggregate counts", () => {
    mocks.config = {
      ...mocks.config,
      data: {
        contact_departments: [
          { slug: "vendas", label: { pt: "Vendas" } },
          { slug: "suporte", label: { pt: "Suporte" } },
        ],
      },
    };
    mocks.departmentSummary = [
      { department: "vendas", total: 4, unread: 2 },
      { department: "suporte", total: 1, unread: 0 },
    ];
    render(<MensagensContent activeTab="departamentos" />);

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Buscar departamentos" }),
      {
        target: { value: "suporte" },
      },
    );
    expect(screen.getByText("Suporte")).toBeInTheDocument();
    expect(screen.queryByText("Vendas")).not.toBeInTheDocument();

    fireEvent.change(
      screen.getByLabelText("Filtrar departamentos por atividade"),
      {
        target: { value: "unread" },
      },
    );
    expect(
      screen.getByText("Nenhum departamento encontrado"),
    ).toBeInTheDocument();
  });
});
