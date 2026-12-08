import React from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  users: [] as never[],
  create: vi.fn(),
  update: vi.fn(),
  invalidate: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
  getGetApiAuthMeQueryKey: () => ["me"],
  getGetApiUsersQueryKey: () => ["users"],
  useGetApiUsers: () => ({ data: { items: mocks.users }, isLoading: false }),
  postApiUsers: mocks.create,
  patchApiUsersId: mocks.update,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => unknown;
    onSuccess?: () => unknown;
  }) => ({
    isPending: false,
    mutate: async (value: unknown, callbacks?: { onSuccess?: () => void }) => {
      const result = await options.mutationFn(value as never);
      await options.onSuccess?.();
      callbacks?.onSuccess?.();
      return result;
    },
  }),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({ children }: React.PropsWithChildren) => (
    <main>{children}</main>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-input", () => ({
  AdminInput: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
  AdminLabel: ({
    children,
    ...props
  }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
    <label {...props}>{children}</label>
  ),
}));
vi.mock("@/app/admin/_components/crud/status-badge", () => ({
  StatusBadge: ({ status }: { status: string }) => <span>{status}</span>,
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
vi.mock("@/app/admin/_components/crud/admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({
    open,
    title,
    description,
    confirmLabel,
    onConfirm,
    onCancel,
  }: {
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        <p>{description}</p>
        <button onClick={onConfirm}>{confirmLabel}</button>
        <button onClick={onCancel}>Cancelar</button>
      </div>
    ) : null,
}));
vi.mock("@/app/admin/_components/crud/admin-data-table", () => ({
  AdminDataTable: ({
    columns,
    data,
    emptyTitle,
    emptyDescription,
    emptyAction,
    action,
  }: {
    columns: { key: string; render?: (row: never) => React.ReactNode }[];
    data: never[];
    emptyTitle: string;
    emptyDescription: string;
    emptyAction: React.ReactNode;
    action: React.ReactNode;
  }) => (
    <section>
      {action}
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
          {emptyAction}
        </div>
      )}
    </section>
  ),
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  DialogContent: ({ children }: React.PropsWithChildren) => (
    <section role="dialog">{children}</section>
  ),
  DialogBody: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  DialogFooter: ({ children }: React.PropsWithChildren) => (
    <footer>{children}</footer>
  ),
  DialogHeader: ({ children }: React.PropsWithChildren) => (
    <header>{children}</header>
  ),
  DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input
      {...props}
      aria-label={
        props.type === "email"
          ? "E-mail"
          : props.type === "password"
            ? "Senha"
            : "Nome"
      }
    />
  ),
}));
vi.mock("@/components/ui/select", () => ({
  SelectGroup: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  SelectLabel: ({ children }: React.PropsWithChildren) => (
    <span>{children}</span>
  ),
  Select: ({
    children,
    value,
    onValueChange,
  }: React.PropsWithChildren<{
    value: string;
    onValueChange: (value: string) => void;
  }>) => (
    <div
      data-testid={
        ["ADMIN", "EDITOR", "SUPER_ADMIN"].includes(value)
          ? "role-select"
          : "timezone-select"
      }
      data-value={value}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{
                onValueChange?: (value: string) => void;
              }>,
              { onValueChange },
            )
          : child,
      )}
    </div>
  ),
  SelectTrigger: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  SelectValue: ({ placeholder }: { placeholder: string }) => (
    <span>{placeholder}</span>
  ),
  SelectContent: ({
    children,
    onValueChange,
  }: React.PropsWithChildren<{ onValueChange?: (value: string) => void }>) => (
    <div>
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{
                onValueChange?: (value: string) => void;
              }>,
              { onValueChange },
            )
          : child,
      )}
    </div>
  ),
  SelectItem: ({
    children,
    value,
    onValueChange,
  }: React.PropsWithChildren<{
    value: string;
    onValueChange?: (value: string) => void;
  }>) => (
    <button type="button" onClick={() => onValueChange?.(value)}>
      {children}
    </button>
  ),
}));

import AdminUsuariosPage from "./page";

const user = {
  id: "user-1",
  name: "Ana Costa",
  email: "ana@example.com",
  role: "ADMIN",
  is_active: true,
  last_login: "2026-01-15T00:00:00.000Z",
};

describe("AdminUsuariosPage", () => {
  beforeEach(() => {
    mocks.users = [user] as never[];
    mocks.create.mockReset().mockResolvedValue({});
    mocks.update.mockReset().mockResolvedValue({});
    mocks.invalidate.mockReset().mockResolvedValue(undefined);
  });

  it("shows user profile, status, last login and opens the translated role editor", () => {
    render(<AdminUsuariosPage />);
    expect(screen.getByText("Ana Costa")).toBeInTheDocument();
    expect(screen.getByText("ana@example.com")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE")).toBeInTheDocument();
    expect(screen.getByText("14/01/2026")).toBeInTheDocument();
    fireEvent.click(
      within(screen.getByRole("article")).getByRole("button", {
        name: "Editar",
      }),
    );
    expect(
      screen.getByRole("heading", { name: "Editar Usuário" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Asia/Tokyo" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "UTC" })).toBeInTheDocument();
    expect(screen.queryByLabelText("E-mail")).not.toBeInTheDocument();
    expect(screen.getByTestId("role-select")).toHaveAttribute(
      "data-value",
      "ADMIN",
    );
  });

  it("creates users with role and credentials and invalidates the query", async () => {
    render(<AdminUsuariosPage />);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Novo usuário" })[0]!,
    );
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "João Lima" },
    });
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "joao@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "senha-segura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Editor" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith({
        name: "João Lima",
        email: "joao@example.com",
        password: "senha-segura",
        role: "EDITOR",
        time_zone: "America/Sao_Paulo",
      }),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["users"] });
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["me"] });
  });

  it("updates an existing user and confirms activation changes", async () => {
    render(<AdminUsuariosPage />);
    fireEvent.click(
      within(screen.getByRole("article")).getByRole("button", {
        name: "Editar",
      }),
    );
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Ana Costa Silva" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("user-1", {
        name: "Ana Costa Silva",
        role: "ADMIN",
        time_zone: "America/Sao_Paulo",
      }),
    );

    fireEvent.click(
      within(screen.getByRole("article")).getByRole("button", {
        name: "Desativar",
      }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "não terá mais acesso ao painel",
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Desativar",
      }),
    );
    await waitFor(() =>
      expect(mocks.update).toHaveBeenLastCalledWith("user-1", {
        is_active: false,
      }),
    );
  });
});
