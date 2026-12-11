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
  useGetApiCategoriesAdmin: () => ({
    data: [
      {
        id: "category-1",
        name: { pt: "Amplificadores" },
        lines: [{ line_id: "line-1", name: { pt: "X Series" } }],
      },
      {
        id: "category-2",
        name: { pt: "Acessórios" },
        lines: [{ line_id: "line-2", name: { pt: "Cabos" } }],
      },
    ],
  }),
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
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
  StatusBadge: ({ status, tooltip }: { status: string; tooltip?: string }) => (
    <span title={tooltip}>{status}</span>
  ),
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
  launch_date: null,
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
      "/painel-web/produtos/product-1",
    );
    expect(
      within(screen.getByRole("article")).getByText("Amplificadores"),
    ).toBeInTheDocument();
    expect(screen.getByText("X Series")).toBeInTheDocument();
    expect(screen.getByText("Em linha")).toBeInTheDocument();
    expect(screen.getByText("Sim")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver" })).toHaveAttribute(
      "href",
      "/produto/amplificador-x",
    );
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/painel-web/produtos/product-1",
    );
    expect(screen.getByTitle("pt")).toHaveClass("opacity-100");
    expect(screen.getByTitle("es")).toHaveClass("opacity-25");
  });

  it("shows the scheduled publication date in the user's time zone tooltip", () => {
    const launchDate = "2027-01-15T15:30:00.000Z";
    mocks.result = {
      ...mocks.result,
      data: {
        items: [{ ...product, status: "SCHEDULED", launch_date: launchDate }],
        total: 1,
      } as never,
    };

    render(<AdminProdutos />);

    expect(screen.getByText("SCHEDULED")).toHaveAttribute(
      "title",
      "Agendado para 15/01/2027, 12:30",
    );
  });

  it("applies multiple filters together, displays their count and resets pagination", async () => {
    render(<AdminProdutos />);
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Categoria" }), {
      target: { value: "category-1" },
    });
    fireEvent.change(
      screen.getByRole("combobox", { name: "Status de publicação" }),
      {
        target: { value: "PUBLISHED" },
      },
    );
    expect(mocks.params.at(-1)).toMatchObject({
      category_id: "category-1",
      status: "PUBLISHED",
      page: 1,
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Filtros, 2 filtros ativos" }),
    );
    const dialog = within(
      screen.getByRole("dialog", { name: "Filtrar produtos" }),
    );
    expect(dialog.queryByLabelText("Procurar")).not.toBeInTheDocument();
    expect(
      dialog.queryByRole("option", { name: "Cabos" }),
    ).not.toBeInTheDocument();
    fireEvent.change(dialog.getByLabelText("Linha de produto"), {
      target: { value: "line-1" },
    });
    fireEvent.change(dialog.getByLabelText("Situação comercial"), {
      target: { value: "true" },
    });
    fireEvent.change(dialog.getByLabelText("Exportação"), {
      target: { value: "false" },
    });
    fireEvent.change(dialog.getByLabelText("Idioma"), {
      target: { value: "en" },
    });
    fireEvent.change(dialog.getByLabelText("Ordenar por"), {
      target: { value: "newest" },
    });
    expect(mocks.params.at(-1)).toMatchObject({ line_id: undefined });
    fireEvent.click(dialog.getByRole("button", { name: "Aplicar filtros" }));
    await waitFor(() =>
      expect(mocks.params.at(-1)).toMatchObject({
        category_id: "category-1",
        line_id: "line-1",
        status: "PUBLISHED",
        is_discontinued: true,
        is_export: false,
        locale: "en",
        sort: "newest",
        page: 1,
      }),
    );
    const button = screen.getByRole("button", {
      name: "Filtros, 6 filtros ativos",
    });
    expect(button).toHaveTextContent("6");
    expect(button).toHaveClass("border-primary");
    fireEvent.click(screen.getByRole("button", { name: "Amplificadores" }));
    expect(mocks.params.at(-1)).toMatchObject({
      category_id: undefined,
      line_id: undefined,
      is_export: false,
      page: 1,
    });
    expect(
      screen.getByRole("button", { name: "Filtros, 4 filtros ativos" }),
    ).toBeVisible();
  });

  it("keeps the debounced search when clearing the modal and leaves canceled choices unapplied", async () => {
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
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    const dialog = within(
      screen.getByRole("dialog", { name: "Filtrar produtos" }),
    );
    fireEvent.change(dialog.getByLabelText("Linha de produto"), {
      target: { value: "false" },
    });
    fireEvent.click(dialog.getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    const reopened = within(
      screen.getByRole("dialog", { name: "Filtrar produtos" }),
    );
    expect(reopened.getByLabelText("Linha de produto")).toHaveValue("");
    fireEvent.change(reopened.getByLabelText("Linha de produto"), {
      target: { value: "false" },
    });
    fireEvent.click(reopened.getByRole("button", { name: "Aplicar filtros" }));
    expect(mocks.params.at(-1)).toMatchObject({
      q: "subwoofer",
      has_line: false,
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Filtros, 1 filtro ativo" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
    expect(screen.getByRole("textbox", { name: "Procurar" })).toHaveValue(
      "subwoofer",
    );
    expect(mocks.params.at(-1)).toMatchObject({ q: "subwoofer", page: 1 });
    expect(mocks.params.at(-1)).not.toHaveProperty("has_line");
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
    ).toHaveAttribute("href", "/painel-web/login");
  });
});
