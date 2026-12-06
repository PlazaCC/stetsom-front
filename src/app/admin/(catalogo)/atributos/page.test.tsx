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
  attributes: [] as {
    id: string;
    name: { pt: string; en?: string };
    created_at: string;
  }[],
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  invalidate: vi.fn(),
  apiError: vi.fn(),
  capture: vi.fn(),
  clear: vi.fn(),
  fields: {} as Record<string, string>,
}));
vi.mock("@/api/stetsom", () => ({
  deleteApiAttributesId: mocks.remove,
  getGetApiAttributesQueryKey: () => ["attributes"],
  patchApiAttributesId: mocks.update,
  postApiAttributes: mocks.create,
  useGetApiAttributes: () => ({ data: mocks.attributes, isLoading: false }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => unknown;
    onSuccess?: () => unknown;
    onError?: (error: Error) => unknown;
  }) => ({
    isPending: false,
    mutate: async (value: unknown) => {
      try {
        await options.mutationFn(value as never);
        await options.onSuccess?.();
      } catch (error) {
        await options.onError?.(error as Error);
      }
    },
  }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ apiError: mocks.apiError }),
}));
vi.mock("@/lib/forms/api-form-errors", () => ({
  useApiFormErrors: () => ({
    capture: mocks.capture,
    clear: mocks.clear,
    get: (path: string) => mocks.fields[path],
  }),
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
    toolbar,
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
    toolbar: React.ReactNode;
    action: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
    emptyAction?: React.ReactNode;
  }) => (
    <section>
      {toolbar}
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
vi.mock("@/app/admin/_components/crud/admin-search-input", () => ({
  AdminSearchInput: ({
    value,
    onChange,
    placeholder,
  }: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
  }) => (
    <input
      aria-label={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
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
        <button onClick={onCancel}>Cancelar exclusão</button>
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
    errors,
  }: {
    label: string;
    value: { pt: string };
    onChange: (value: { pt: string }) => void;
    errors?: Partial<Record<"pt" | "en" | "es", string>>;
  }) => (
    <label>
      {label}
      <input
        aria-label={label}
        value={value.pt}
        onChange={(event) => onChange({ pt: event.target.value })}
      />
      {errors?.pt && <span>{errors.pt}</span>}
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

import AdminAtributosPage from "./page";

const attribute = (
  id: string,
  name: string,
  createdAt: string,
  en?: string,
) => ({ id, name: { pt: name, en }, created_at: createdAt });

describe("AdminAtributosPage", () => {
  beforeEach(() => {
    mocks.attributes = [
      attribute("a", "Potência RMS", "2026-01-01", "Power"),
      attribute("b", "Canais", "2026-02-01"),
    ];
    for (const fn of [
      mocks.create,
      mocks.update,
      mocks.remove,
      mocks.invalidate,
      mocks.apiError,
      mocks.capture,
      mocks.clear,
    ])
      fn.mockReset();
    mocks.fields = {};
    mocks.create.mockResolvedValue({ id: "c" });
    mocks.update.mockResolvedValue({ id: "a" });
    mocks.remove.mockResolvedValue(undefined);
    mocks.invalidate.mockResolvedValue(undefined);
  });

  it("filters accents across locales, sorts the list and reports the filtered count", () => {
    render(<AdminAtributosPage />);
    expect(
      within(screen.getByRole("article", { name: "Potência RMS" })).getByRole(
        "img",
        { name: "Idiomas: Português, Inglês" },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("2 atributos")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Buscar atributo" }), {
      target: { value: "potencia" },
    });
    expect(
      screen.getByRole("article", { name: "Potência RMS" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 de 2 atributos")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Buscar atributo" }), {
      target: { value: "power" },
    });
    expect(
      screen.getByRole("article", { name: "Potência RMS" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Buscar atributo" }), {
      target: { value: "desconhecido" },
    });
    expect(screen.getByText("Nenhum atributo encontrado")).toBeInTheDocument();
  });

  it("creates, edits and deletes attributes while invalidating the list", async () => {
    render(<AdminAtributosPage />);
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Novo atributo",
      })[0] as HTMLButtonElement,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Impedância" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith({ name: { pt: "Impedância" } }),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["attributes"] });

    fireEvent.click(
      within(screen.getByRole("article", { name: "Potência RMS" })).getByRole(
        "button",
        { name: "Editar" },
      ),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Potência" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("a", {
        name: { pt: "Potência" },
      }),
    );

    fireEvent.click(
      within(screen.getByRole("article", { name: "Canais" })).getByRole(
        "button",
        { name: "Excluir" },
      ),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Excluir",
      }),
    );
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("b"));
  });

  it("shows API field errors and reports failed saves", async () => {
    mocks.fields["name.pt"] = "Informe o nome do atributo.";
    render(<AdminAtributosPage />);
    fireEvent.click(screen.getByRole("button", { name: "Novo atributo" }));
    expect(screen.getByText("Informe o nome do atributo.")).toBeInTheDocument();

    const error = new Error("invalid name");
    mocks.create.mockRejectedValueOnce(error);
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(mocks.capture).toHaveBeenCalledWith(error));
    expect(mocks.apiError).toHaveBeenCalledWith(
      error,
      "Revise os campos destacados.",
    );
  });
});
