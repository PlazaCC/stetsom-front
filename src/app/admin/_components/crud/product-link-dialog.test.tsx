import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  query: {
    data: null as { items: Record<string, unknown>[]; total: number } | null,
    isLoading: false,
    isError: false,
  },
  queryOptions: vi.fn(),
  patch: vi.fn(),
  success: vi.fn(),
  apiError: vi.fn(),
  onOpenChange: vi.fn(),
  onLinked: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  patchApiProductsId: mocks.patch,
  useGetApiProductsAdmin: (params: unknown, options: unknown) => {
    mocks.queryOptions(params, options);
    return mocks.query;
  },
}));
vi.mock("@tanstack/react-query", () => ({
  useMutation: (options: {
    mutationFn: () => unknown;
    onSuccess?: () => unknown;
    onError?: (error: unknown) => unknown;
  }) => ({
    isPending: false,
    mutate: async () => {
      try {
        await options.mutationFn();
        await options.onSuccess?.();
      } catch (error) {
        options.onError?.(error);
      }
    },
  }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ success: mocks.success, apiError: mocks.apiError }),
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    open,
    children,
  }: React.PropsWithChildren<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }>) => (open ? <div>{children}</div> : null),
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
  DialogDescription: ({ children }: React.PropsWithChildren) => (
    <p>{children}</p>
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
vi.mock("./admin-pagination", () => ({
  AdminPagination: ({
    page,
    onPageChange,
  }: {
    page: number;
    onPageChange: (page: number) => void;
  }) => (
    <nav>
      Page {page}
      <button onClick={() => onPageChange(page + 1)}>Próxima página</button>
    </nav>
  ),
}));
vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    onCheckedChange,
  }: {
    checked: boolean;
    onCheckedChange: (value: boolean) => void;
  }) => (
    <input
      type="checkbox"
      aria-label="Somente sem linha"
      checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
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

import { ProductLinkDialog } from "./product-link-dialog";

const products = [
  {
    id: "product-1",
    name: "Amplificador",
    sku: "AMP-1",
    slug: "amp",
    category: "Categoria atual",
    category_id: "category-1",
    line_id: null,
    line: null,
    thumbnail_url: "/amp.webp",
  },
  {
    id: "product-2",
    name: "Subwoofer",
    sku: null,
    slug: "sub",
    category: "Outra categoria",
    category_id: "category-2",
    line_id: "line-old",
    line: "Linha antiga",
    thumbnail_url: null,
  },
  {
    id: "product-3",
    name: "Tweeter",
    sku: "TWT",
    slug: "twt",
    category: "Categoria atual",
    category_id: "category-1",
    line_id: "line-current",
    line: "Atual",
    thumbnail_url: null,
  },
];

describe("ProductLinkDialog", () => {
  beforeEach(() => {
    mocks.query = {
      data: { items: products, total: 20 },
      isLoading: false,
      isError: false,
    };
    mocks.queryOptions.mockClear();
    for (const fn of [
      mocks.patch,
      mocks.success,
      mocks.apiError,
      mocks.onOpenChange,
      mocks.onLinked,
    ])
      fn.mockReset();
    mocks.patch.mockResolvedValue({});
    mocks.onLinked.mockResolvedValue(undefined);
  });

  it("searches and links a product from another category with its template cleared", async () => {
    render(
      <ProductLinkDialog
        open
        categoryId="category-1"
        lineId="line-current"
        onOpenChange={mocks.onOpenChange}
        onLinked={mocks.onLinked}
      />,
    );
    expect(mocks.queryOptions).toHaveBeenLastCalledWith(
      expect.objectContaining({ has_line: false, page: 1, pageSize: 7 }),
      { query: { enabled: true } },
    );
    expect(screen.getByText("Esta Linha")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Selecionar Tweeter" }),
    ).toBeDisabled();
    fireEvent.change(
      screen.getByRole("textbox", { name: "Buscar por nome, SKU ou path" }),
      { target: { value: "sub" } },
    );
    await waitFor(() =>
      expect(mocks.queryOptions).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: "sub", page: 1 }),
        expect.anything(),
      ),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar Subwoofer" }),
    );
    expect(
      screen.getByText(
        "Este Produto será movido para a Categoria desta Linha e o template atual será removido.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mover e vincular" }));
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith("product-2", {
        category_id: "category-1",
        line_id: "line-current",
        template_id: null,
      }),
    );
    expect(mocks.onLinked).toHaveBeenCalledOnce();
    expect(mocks.onOpenChange).toHaveBeenCalledWith(false);
    expect(mocks.success).toHaveBeenCalledWith("Produto vinculado à linha");
  });

  it("shows loading, error, empty and pagination states and clears selection when filters change", () => {
    mocks.query = { data: null, isLoading: true, isError: false };
    const view = render(
      <ProductLinkDialog
        open
        categoryId="category-1"
        lineId="line-current"
        onOpenChange={mocks.onOpenChange}
        onLinked={mocks.onLinked}
      />,
    );
    expect(screen.getByText(/Carregando Produtos/)).toBeInTheDocument();
    mocks.query = { data: null, isLoading: false, isError: true };
    view.rerender(
      <ProductLinkDialog
        open
        categoryId="category-1"
        lineId="line-current"
        onOpenChange={mocks.onOpenChange}
        onLinked={mocks.onLinked}
      />,
    );
    expect(
      screen.getByText("Não foi possível carregar os Produtos."),
    ).toBeInTheDocument();
    mocks.query = {
      data: { items: [], total: 0 },
      isLoading: false,
      isError: false,
    };
    view.rerender(
      <ProductLinkDialog
        open
        categoryId="category-1"
        lineId="line-current"
        onOpenChange={mocks.onOpenChange}
        onLinked={mocks.onLinked}
      />,
    );
    expect(
      screen.getByText("Nenhum Produto encontrado com os filtros atuais."),
    ).toBeInTheDocument();
    mocks.query = {
      data: { items: products, total: 20 },
      isLoading: false,
      isError: false,
    };
    view.rerender(
      <ProductLinkDialog
        open
        categoryId="category-1"
        lineId="line-current"
        onOpenChange={mocks.onOpenChange}
        onLinked={mocks.onLinked}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar Amplificador" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(screen.getByText("Page 2")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Vincular produto" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(mocks.onOpenChange).toHaveBeenCalledWith(false);
  });
});
