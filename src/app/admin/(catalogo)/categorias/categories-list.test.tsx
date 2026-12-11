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
  categories: [] as never[],
  query: { isError: false, isLoading: false, error: undefined as unknown },
  reorder: vi.fn(),
  invalidate: vi.fn(),
  apiError: { status: 500 },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/api/stetsom", () => ({
  getGetApiCategoriesAdminQueryKey: () => ["categories"],
  putApiCategoriesOrder: mocks.reorder,
  useGetApiCategoriesAdmin: () => ({ ...mocks.query, data: mocks.categories }),
}));
vi.mock("@/api/stetsom/orval-client", () => ({
  toApiError: () => mocks.apiError,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => unknown;
    onSuccess?: () => unknown;
    onError?: () => unknown;
  }) => ({
    isPending: false,
    mutate: async (value: unknown) => {
      try {
        await options.mutationFn(value as never);
        await options.onSuccess?.();
      } catch {
        await options.onError?.();
      }
    },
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
    columns: { key: string; render?: (row: never) => React.ReactNode }[];
    data: never[];
    toolbar: React.ReactNode;
    action: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
    emptyAction: React.ReactNode;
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
    href,
  }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/components/ui/button", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui/button")>()),
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

import { CategoriesList } from "./categories-list";

function category(id: string, pt: string, en: string, order: number) {
  return {
    id,
    name: { pt, en },
    slug: { pt: pt.toLocaleLowerCase() },
    lines: [],
    order,
  };
}

describe("CategoriesList", () => {
  beforeEach(() => {
    mocks.categories = [
      category("one", "Áudio", "Audio", 0),
      category("two", "Energia", "Power", 1),
    ] as never[];
    mocks.query = { isError: false, isLoading: false, error: undefined };
    mocks.apiError = { status: 500 };
    mocks.reorder.mockReset().mockResolvedValue(undefined);
    mocks.invalidate.mockReset().mockResolvedValue(undefined);
  });

  it("filters by translated names and shows an empty state when there is no match", async () => {
    render(<CategoriesList />);
    fireEvent.change(
      screen.getByRole("textbox", { name: "Buscar categoria" }),
      { target: { value: "power" } },
    );
    await waitFor(
      () => expect(screen.getByText("Nova categoria")).toBeInTheDocument(),
      { timeout: 800 },
    );
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(screen.getAllByRole("article")).toHaveLength(1);

    fireEvent.change(
      screen.getByRole("textbox", { name: "Buscar categoria" }),
      { target: { value: "missing" } },
    );
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(
      screen.getByText("Nenhuma categoria encontrada"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ajuste a busca para encontrar categorias."),
    ).toBeInTheDocument();
  });

  it("reorders categories, persists ids and invalidates the list", async () => {
    render(<CategoriesList />);
    const audio = screen.getByText("Áudio").closest("article") as HTMLElement;
    fireEvent.click(
      within(audio).getByRole("button", { name: "Mover Áudio para baixo" }),
    );
    await waitFor(() =>
      expect(mocks.reorder).toHaveBeenCalledWith({
        category_ids: ["two", "one"],
      }),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
  });

  it("shows a login link for authorization errors and a retry message for other errors", () => {
    mocks.query.isError = true;
    mocks.apiError = { status: 403 };
    const { rerender } = render(<CategoriesList />);
    expect(
      screen.getByText("Sua sessão expirou ou não há permissão."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Fazer login novamente" }),
    ).toHaveAttribute("href", "/painel-web/login");

    mocks.apiError = { status: 500 };
    rerender(<CategoriesList />);
    expect(
      screen.getByText(
        "Não foi possível carregar as categorias. Tente novamente.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Fazer login novamente" }),
    ).not.toBeInTheDocument();
  });
});
