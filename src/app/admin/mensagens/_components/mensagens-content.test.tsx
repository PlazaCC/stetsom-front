import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  messages: [] as never[],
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
  patchApiMessagesId: mocks.patch,
  useGetApiMessages: () => ({
    data: { items: mocks.messages },
    isLoading: false,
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
    emptyTitle,
    emptyDescription,
  }: {
    columns: { key: string; render?: (row: never) => React.ReactNode }[];
    data: never[];
    action: React.ReactNode;
    toolbar?: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
  }) => (
    <section>
      {action}
      {toolbar}
      {data.length ? (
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
      )}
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
  beforeEach(() => {
    mocks.messages = [message()] as never[];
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
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Vendas")).toBeInTheDocument();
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
    render(<MensagensContent activeTab="departamentos" />);
    expect(screen.getByText("Vendas")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.queryByText("suporte")).not.toBeInTheDocument();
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
    await waitFor(() => expect(screen.getByText("1")).toBeInTheDocument());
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
});
