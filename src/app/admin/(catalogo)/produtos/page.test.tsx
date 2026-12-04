import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  params: [] as unknown[],
  result: {
    isError: false,
    isLoading: false,
    data: { items: [] as never[], total: 0 },
  },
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
  useGetApiProductsAdmin: (params: unknown) => {
    mocks.params.push(params);
    return mocks.result;
  },
}));
vi.mock("@/components/ui/flag-icons", () => ({
  BrFlag: () => <i>BR</i>,
  EsFlag: () => <i>ES</i>,
  UsFlag: () => <i>US</i>,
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
vi.mock("@/app/admin/_components/crud/filter-chips", () => ({
  FilterChips: ({
    chips,
    onRemove,
  }: {
    chips: { key: string; label: string }[];
    onRemove: (key: string) => void;
  }) => (
    <div>
      {chips.map((chip) => (
        <button key={chip.key} onClick={() => onRemove(chip.key)}>
          {chip.label}
        </button>
      ))}
    </div>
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
    href,
    target,
  }: React.PropsWithChildren<{ href: string; target?: string }>) => (
    <a href={href} target={target}>
      {children}
    </a>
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
    pagination,
  }: {
    columns: { key: string; render?: (row: never) => React.ReactNode }[];
    data: never[];
    toolbar: React.ReactNode;
    action: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
    emptyAction: React.ReactNode;
    pagination?: { page: number; onPageChange: (page: number) => void };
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
      {pagination && (
        <button onClick={() => pagination.onPageChange(pagination.page + 1)}>
          Próxima página
        </button>
      )}
    </section>
  ),
}));

import AdminProdutos from "./page";

const product = {
  id: "product-1",
  name: "Amplificador X",
  slug: "amplificador-x",
  category: "Amplificadores",
  line: "X Series",
  thumbnail_url: "https://cdn.test/x.jpg",
  languages: ["pt-BR", "en"],
  is_discontinued: false,
  is_export: true,
  status: "PUBLISHED",
};

describe("AdminProdutos", () => {
  beforeEach(() => {
    mocks.params = [];
    mocks.result = {
      isError: false,
      isLoading: false,
      data: { items: [product] as never[], total: 25 },
    };
  });

  it("renders product details, localized flags and public/edit links", () => {
    render(<AdminProdutos />);
    expect(screen.getByText("Amplificador X")).toHaveAttribute(
      "href",
      "/admin/produtos/product-1",
    );
    expect(screen.getByText("Amplificadores")).toBeInTheDocument();
    expect(screen.getByText("X Series")).toBeInTheDocument();
    expect(screen.getByText("Em linha")).toBeInTheDocument();
    expect(screen.getByText("Sim")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver" })).toHaveAttribute(
      "href",
      "/produto/amplificador-x",
    );
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/admin/produtos/product-1",
    );
    expect(screen.getByTitle("pt")).toHaveClass("opacity-100");
    expect(screen.getByTitle("es")).toHaveClass("opacity-25");
  });

  it("applies status and export filters, removes chips and paginates", async () => {
    render(<AdminProdutos />);
    fireEvent.click(screen.getByRole("button", { name: "Filtrar" }));
    fireEvent.click(screen.getByRole("button", { name: "Publicado" }));
    fireEvent.click(screen.getByRole("button", { name: "Filtrar" }));
    fireEvent.click(screen.getByRole("button", { name: "Exportação" }));
    await waitFor(() =>
      expect(mocks.params.at(-1)).toMatchObject({
        status: "PUBLISHED",
        is_export: true,
        page: 1,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Publicado" }));
    expect(mocks.params.at(-1)).toMatchObject({
      status: undefined,
      is_export: true,
      page: 1,
    });
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(mocks.params.at(-1)).toMatchObject({ page: 2, pageSize: 12 });
  });

  it("debounces search and resets pagination when the query changes", async () => {
    render(<AdminProdutos />);
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Procurar" }), {
      target: { value: "subwoofer" },
    });
    await waitFor(
      () =>
        expect(mocks.params.at(-1)).toMatchObject({ q: "subwoofer", page: 1 }),
      { timeout: 1000 },
    );
  });

  it("shows a login path when the API reports an authorization error", () => {
    mocks.result = {
      isError: true,
      isLoading: false,
      data: { items: [], total: 0 },
    };
    render(<AdminProdutos />);
    expect(
      screen.getByText("Sessão expirada ou sem permissão."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Fazer login novamente" }),
    ).toHaveAttribute("href", "/admin/login");
  });
});
