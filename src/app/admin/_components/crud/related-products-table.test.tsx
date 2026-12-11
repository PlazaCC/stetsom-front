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
  result: {
    data: { items: [] as never[], total: 0 },
    isLoading: false,
    isError: false,
  },
  params: [] as unknown[],
  update: vi.fn(),
  invalidate: vi.fn(),
  success: vi.fn(),
  apiError: vi.fn(),
}));
vi.mock("@/api/stetsom", () => ({
  getGetApiCategoriesAdminQueryKey: () => ["categories"],
  getGetApiProductsAdminQueryKey: () => ["products"],
  patchApiProductsId: mocks.update,
  useGetApiProductsAdmin: (params: unknown) => {
    mocks.params.push(params);
    return mocks.result;
  },
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (product: never) => unknown;
    onSuccess?: (result: unknown, product: never) => unknown;
    onError?: (error: Error) => unknown;
  }) => ({
    isPending: false,
    mutate: async (product: unknown) => {
      try {
        const result = await options.mutationFn(product as never);
        await options.onSuccess?.(result, product as never);
      } catch (error) {
        options.onError?.(error as Error);
      }
    },
  }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ success: mocks.success, apiError: mocks.apiError }),
}));
vi.mock("./admin-data-table", () => ({
  AdminDataTable: ({
    columns,
    data,
    toolbar,
    action,
    emptyTitle,
    emptyDescription,
    error,
    pagination,
  }: {
    columns: { key: string; render?: (row: never) => React.ReactNode }[];
    data: never[];
    toolbar: React.ReactNode;
    action: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
    error?: React.ReactNode;
    pagination?: { page: number; onPageChange: (page: number) => void };
  }) => (
    <section>
      {action}
      {toolbar}
      {error}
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
      {pagination && (
        <button onClick={() => pagination.onPageChange(pagination.page + 1)}>
          Próxima página
        </button>
      )}
    </section>
  ),
}));
vi.mock("./admin-search-input", () => ({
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
vi.mock("./admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({
    open,
    title,
    onConfirm,
    onCancel,
  }: {
    open: boolean;
    title: string;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        <button onClick={onConfirm}>Confirmar remoção</button>
        <button onClick={onCancel}>Cancelar</button>
      </div>
    ) : null,
}));
vi.mock("./admin-row-actions", () => ({
  AdminRowActions: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  AdminRowAction: ({
    children,
    href,
    onClick,
  }: React.PropsWithChildren<{ href?: string; onClick?: () => void }>) =>
    href ? (
      <a href={href}>{children}</a>
    ) : (
      <button onClick={onClick}>{children}</button>
    ),
}));
vi.mock("./product-link-dialog", () => ({
  ProductLinkDialog: ({
    open,
    onLinked,
    onOpenChange,
  }: {
    open: boolean;
    onLinked: () => void;
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div role="dialog">
        <button
          onClick={() => {
            void onLinked();
            onOpenChange(false);
          }}
        >
          Concluir vínculo
        </button>
      </div>
    ) : null,
}));
vi.mock("./status-badge", () => ({
  StatusBadge: ({ status }: { status: string }) => <span>{status}</span>,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

import { RelatedProductsTable } from "./related-products-table";

const product = {
  id: "product-1",
  name: "Amplificador",
  sku: "ST-100",
  status: "PUBLISHED",
  category_id: "category-1",
  line_id: "line-1",
  thumbnail_url: "/amp.webp",
};

describe("RelatedProductsTable", () => {
  beforeEach(() => {
    mocks.result = {
      data: { items: [product] as never[], total: 20 },
      isLoading: false,
      isError: false,
    };
    mocks.params = [];
    mocks.update.mockReset().mockResolvedValue(undefined);
    mocks.invalidate.mockReset().mockResolvedValue(undefined);
    mocks.success.mockReset();
    mocks.apiError.mockReset();
  });

  it("shows linked products, debounces search and paginates in the current line", async () => {
    render(<RelatedProductsTable categoryId="category-1" lineId="line-1" />);
    expect(screen.getByText("Amplificador")).toBeInTheDocument();
    expect(screen.getByText("ST-100")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/painel-web/produtos/product-1",
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Buscar produto vinculado" }),
      { target: { value: "   amp  " } },
    );
    await waitFor(
      () =>
        expect(mocks.params.at(-1)).toMatchObject({
          q: "amp",
          category_id: "category-1",
          line_id: "line-1",
          page: 1,
        }),
      { timeout: 900 },
    );
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(mocks.params.at(-1)).toMatchObject({ page: 2, pageSize: 8 });
  });

  it("links products and refreshes product and category lists", async () => {
    render(<RelatedProductsTable categoryId="category-1" lineId="line-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Vincular produto" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Concluir vínculo",
      }),
    );
    await waitFor(() =>
      expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["products"] }),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["categories"] });
  });

  it("confirms unlinking, sends a partial update and notifies the caller", async () => {
    const onProductUnlinked = vi.fn();
    render(
      <RelatedProductsTable
        categoryId="category-1"
        lineId="line-1"
        onProductUnlinked={onProductUnlinked}
      />,
    );
    fireEvent.click(
      within(screen.getByRole("article")).getByRole("button", {
        name: "Remover vínculo",
      }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(
      'Remover "Amplificador" da linha?',
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Confirmar remoção",
      }),
    );
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("product-1", {
        category_id: "category-1",
        line_id: null,
      }),
    );
    expect(onProductUnlinked).toHaveBeenCalledWith("product-1");
    expect(mocks.success).toHaveBeenCalledWith("Produto removido da linha");
    expect(mocks.invalidate).toHaveBeenCalledTimes(2);
  });

  it("shows query errors and an empty state without link actions when context is missing", () => {
    mocks.result = {
      data: { items: [], total: 0 },
      isLoading: false,
      isError: true,
    };
    const { rerender } = render(<RelatedProductsTable />);
    expect(
      screen.getByText("Não foi possível carregar os produtos."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Vincular produto" }),
    ).not.toBeInTheDocument();
    mocks.result = {
      data: { items: [], total: 0 },
      isLoading: false,
      isError: false,
    };
    rerender(<RelatedProductsTable />);
    expect(screen.getByText("Nenhum produto vinculado")).toBeInTheDocument();
  });
});
