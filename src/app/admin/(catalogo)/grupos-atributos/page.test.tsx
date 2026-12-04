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
  groups: [] as {
    id: string;
    name: { pt: string; en?: string };
    created_at: string;
  }[],
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  invalidate: vi.fn(),
  apiError: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@/api/stetsom", () => ({
  deleteApiAttributeGroupsId: mocks.remove,
  getGetApiAttributeGroupsQueryKey: () => ["attribute-groups"],
  patchApiAttributeGroupsId: mocks.update,
  postApiAttributeGroups: mocks.create,
  useGetApiAttributeGroups: () => ({ data: mocks.groups, isLoading: false }),
}));
vi.mock("@/api/stetsom/orval-client", () => ({
  OrvalApiError: class extends Error {},
  toApiError: () => ({ code: "CONFLICT" }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => unknown;
    onSuccess?: (result: unknown) => unknown;
    onError?: (error: Error) => unknown;
  }) => ({
    isPending: false,
    mutate: async (value: unknown) => {
      try {
        const result = await options.mutationFn(value as never);
        await options.onSuccess?.(result);
      } catch (error) {
        options.onError?.(error as Error);
      }
    },
  }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ apiError: mocks.apiError, error: mocks.error }),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({ children }: React.PropsWithChildren) => (
    <main>{children}</main>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-data-table", () => ({
  AdminDataTable: ({
    columns,
    data,
    action,
    emptyTitle,
    emptyDescription,
    emptyAction,
  }: {
    columns: {
      key: string;
      render?: (row: {
        id: string;
        name: { pt: string; en?: string };
        created_at: string;
      }) => React.ReactNode;
    }[];
    data: {
      id: string;
      name: { pt: string; en?: string };
      created_at: string;
    }[];
    action: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
    emptyAction: React.ReactNode;
  }) => (
    <section>
      {action}
      {data.length ? (
        data.map((row) => (
          <article key={row.id} aria-label={row.name.pt}>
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
    confirmLabel,
    onConfirm,
  }: {
    open: boolean;
    title: string;
    confirmLabel: string;
    onConfirm: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        <button onClick={onConfirm}>{confirmLabel}</button>
      </div>
    ) : null,
}));
vi.mock("@/app/admin/_components/crud/copy-id", () => ({
  CopyId: ({ value }: { value: string }) => <span>{value}</span>,
}));
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { pt: string };
    onChange: (value: { pt: string }) => void;
  }) => (
    <label>
      {label}
      <input
        aria-label={label}
        value={value.pt}
        onChange={(event) => onChange({ pt: event.target.value })}
      />
    </label>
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
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

import AdminGruposAtributosPage from "./page";

describe("AdminGruposAtributosPage", () => {
  beforeEach(() => {
    mocks.groups = [
      {
        id: "group-1",
        name: { pt: "Áudio", en: "Audio" },
        created_at: "2026-01-01",
      },
    ];
    for (const fn of [
      mocks.create,
      mocks.update,
      mocks.remove,
      mocks.invalidate,
      mocks.apiError,
      mocks.error,
    ])
      fn.mockReset();
    mocks.create.mockResolvedValue({ id: "group-2" });
    mocks.update.mockResolvedValue({ id: "group-1" });
    mocks.remove.mockRejectedValue(new Error("in use"));
    mocks.invalidate.mockResolvedValue(undefined);
  });

  it("creates and edits translated attribute groups", async () => {
    render(<AdminGruposAtributosPage />);
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Novo grupo",
      })[0] as HTMLButtonElement,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Potência" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith({ name: { pt: "Potência" } }),
    );
    fireEvent.click(
      within(screen.getByRole("article", { name: "Áudio" })).getByRole(
        "button",
        { name: "Editar" },
      ),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Áudio e potência" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("group-1", {
        name: { pt: "Áudio e potência" },
      }),
    );
  });

  it("explains why an in-use group cannot be deleted", async () => {
    render(<AdminGruposAtributosPage />);
    fireEvent.click(
      within(screen.getByRole("article", { name: "Áudio" })).getByRole(
        "button",
        { name: "Excluir" },
      ),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Excluir",
      }),
    );
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("group-1"));
    expect(mocks.error).toHaveBeenCalledWith(
      "Este grupo está em uso",
      expect.stringContaining("templates e produtos"),
    );
    expect(mocks.apiError).not.toHaveBeenCalled();
  });
});
