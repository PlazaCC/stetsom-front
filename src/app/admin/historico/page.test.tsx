import { fireEvent, render, screen } from "@testing-library/react";
import type { AuditEntry } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auditResult: {
    data: { items: [] as AuditEntry[], total: 0 },
    isLoading: false,
  },
  auditCalls: [] as unknown[][],
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
  useGetApiAudit: (...args: unknown[]) => {
    mocks.auditCalls.push(args);
    return mocks.auditResult;
  },
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));
vi.mock("@/app/admin/_components/crud/filter-chips", () => ({
  FilterChips: ({
    chips,
    onRemove,
  }: {
    chips: { label: string }[];
    onRemove: () => void;
  }) => (
    <div>
      {chips.map((chip) => (
        <span key={chip.label}>{chip.label}</span>
      ))}
      {chips.length > 0 && (
        <button type="button" onClick={onRemove}>
          Remover filtro
        </button>
      )}
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/status-badge", () => ({
  StatusBadge: ({ status }: { status: string }) => <span>{status}</span>,
}));
vi.mock("@/app/admin/_components/crud/admin-data-table", () => ({
  AdminDataTable: ({
    columns,
    data,
    emptyTitle,
    isLoading,
    pagination,
    toolbar,
  }: {
    columns: {
      key: string;
      render: (entry: AuditEntry) => React.ReactNode;
    }[];
    data: AuditEntry[];
    emptyTitle: string;
    isLoading: boolean;
    pagination?: {
      page: number;
      onPageChange: (page: number) => void;
    };
    toolbar: React.ReactNode;
  }) => (
    <section>
      {toolbar}
      {isLoading ? (
        <p>Carregando histórico</p>
      ) : data.length > 0 ? (
        data.map((entry) => (
          <article key={entry.id}>
            {columns.map((column) => (
              <div key={column.key}>{column.render(entry)}</div>
            ))}
          </article>
        ))
      ) : (
        <p>{emptyTitle}</p>
      )}
      {pagination && (
        <button
          type="button"
          onClick={() => pagination.onPageChange(pagination.page + 1)}
        >
          Próxima página
        </button>
      )}
    </section>
  ),
}));

import AdminHistoricoPage from "./page";

beforeEach(() => {
  mocks.auditCalls = [];
  mocks.auditResult = {
    data: { items: [], total: 0 },
    isLoading: false,
  };
});

describe("AdminHistoricoPage", () => {
  it("filters audit history by entity and resets the filter to the complete history", () => {
    render(<AdminHistoricoPage />);

    expect(screen.getByText("Nenhuma entrada registrada")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Filtrar por entidade" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Produtos" }));

    expect(mocks.auditCalls.at(-1)?.[0]).toEqual({
      entity: "products",
      limit: 20,
      offset: 0,
    });
    expect(
      screen.getByText("Nenhuma alteração encontrada para esta entidade"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover filtro" }));
    expect(mocks.auditCalls.at(-1)?.[0]).toEqual({
      entity: undefined,
      limit: 20,
      offset: 0,
    });
  });

  it("advances by the page size and renders audit details with and without an avatar", () => {
    mocks.auditResult = {
      data: {
        total: 45,
        items: [
          {
            id: "with-avatar",
            user_id: "user-1",
            user_name: "Ana",
            user_avatar: "/ana.webp",
            action: "UPDATE",
            action_sentence: "Atualizou o produto",
            entity: "products",
            created_at: "2026-01-02T12:30:00.000Z",
          },
          {
            id: "without-avatar",
            user_id: "user-2",
            user_name: "Bruno",
            action: "CREATE",
            action_sentence: "Criou a categoria",
            entity: "categories",
            created_at: "2026-01-03T12:30:00.000Z",
          },
        ],
      },
      isLoading: false,
    };
    render(<AdminHistoricoPage />);

    expect(screen.getByRole("img", { name: "Ana" })).toHaveAttribute(
      "src",
      "/ana.webp",
    );
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.getByText("Atualizou o produto")).toBeInTheDocument();
    expect(screen.getByText("Criou a categoria")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));

    expect(mocks.auditCalls.at(-1)?.[0]).toEqual({
      entity: undefined,
      limit: 20,
      offset: 20,
    });
  });
});
