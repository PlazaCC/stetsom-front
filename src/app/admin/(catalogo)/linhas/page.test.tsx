import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  query: { data: [] as never[], isError: false, isLoading: false },
  error: { status: 500 },
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiCategoriesAdmin: () => mocks.query,
  toApiError: () => mocks.error,
}));
vi.mock("@/api/stetsom/orval-client", () => ({
  toApiError: () => mocks.error,
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({ children }: React.PropsWithChildren) => (
    <main>{children}</main>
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
    href,
    children,
  }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href}>{children}</a>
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
  }: {
    columns: { key: string; render?: (row: never) => React.ReactNode }[];
    data: never[];
    toolbar: React.ReactNode;
    action: React.ReactNode;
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

import AdminLinhasPage from "./page";

const categories = [
  {
    id: "cat-1",
    name: { pt: "Amplificadores", en: "Amplifiers" },
    lines: [
      {
        line_id: "line-1",
        name: { pt: "Série X", en: "Series X" },
        slug: { pt: "serie-x", en: "series-x" },
        cover_source: "MANUAL",
      },
    ],
  },
];

describe("AdminLinhasPage", () => {
  beforeEach(() => {
    mocks.query = {
      data: categories as never[],
      isError: false,
      isLoading: false,
    };
  });

  it("lists line and category details with an edit route", () => {
    render(<AdminLinhasPage />);
    expect(screen.getByText("Série X")).toBeInTheDocument();
    expect(screen.getByText("Amplificadores")).toBeInTheDocument();
    expect(screen.getByText("/serie-x")).toBeInTheDocument();
    expect(screen.getByText("Configurada")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/painel-web/linhas/line-1?category=cat-1",
    );
  });

  it("searches localized names, slug, and category and shows a filtered empty state", async () => {
    render(<AdminLinhasPage />);
    fireEvent.change(
      screen.getByRole("textbox", { name: "Buscar linha ou categoria" }),
      { target: { value: "  SERIES X " } },
    );
    await waitFor(
      () => expect(screen.getByText("Série X")).toBeInTheDocument(),
      { timeout: 800 },
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Buscar linha ou categoria" }),
      { target: { value: "inexistente" } },
    );
    await waitFor(
      () =>
        expect(
          screen.getByText("Nenhuma linha encontrada"),
        ).toBeInTheDocument(),
      { timeout: 800 },
    );
    expect(
      screen.getByText("Ajuste a busca para encontrar linhas."),
    ).toBeInTheDocument();
  });

  it("shows a reauthentication link for authorization errors and a retry message otherwise", () => {
    mocks.query = { data: [] as never[], isError: true, isLoading: false };
    mocks.error = { status: 403 };
    const { rerender } = render(<AdminLinhasPage />);
    expect(
      screen.getByText("Sua sessão expirou ou não há permissão."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Fazer login novamente" }),
    ).toHaveAttribute("href", "/painel-web/login");
    mocks.error = { status: 500 };
    rerender(<AdminLinhasPage />);
    expect(
      screen.getByText("Não foi possível carregar as linhas. Tente novamente."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Fazer login novamente" }),
    ).not.toBeInTheDocument();
  });
});
