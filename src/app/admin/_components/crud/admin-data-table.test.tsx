import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminDataTable, type AdminTableColumn } from "./admin-data-table";

vi.mock("@dnd-kit/core", () => ({
  DndContext: ({
    children,
    onDragEnd,
  }: {
    children: React.ReactNode;
    onDragEnd: (event: unknown) => void;
  }) => (
    <div>
      <button
        type="button"
        onClick={() => onDragEnd({ active: { id: "p1" }, over: { id: "p2" } })}
      >
        Mover primeiro
      </button>
      <button
        type="button"
        onClick={() => onDragEnd({ active: { id: "p1" }, over: { id: "p1" } })}
      >
        Manter ordem
      </button>
      <button
        type="button"
        onClick={() => onDragEnd({ active: { id: "p1" }, over: null })}
      >
        Soltar fora
      </button>
      {children}
    </div>
  ),
  PointerSensor: {},
  KeyboardSensor: {},
  closestCenter: vi.fn(),
  sortableKeyboardCoordinates: vi.fn(),
  useSensor: vi.fn(),
  useSensors: vi.fn(),
}));
vi.mock("@dnd-kit/sortable", () => ({
  SortableContext: ({ children }: { children: React.ReactNode }) => children,
  arrayMove: <T,>(items: T[], from: number, to: number) => {
    const next = [...items];
    const [item] = next.splice(from, 1);
    if (item !== undefined) next.splice(to, 0, item);
    return next;
  },
  verticalListSortingStrategy: {},
  sortableKeyboardCoordinates: vi.fn(),
}));
vi.mock("./admin-sortable-table-row", () => ({
  AdminSortableTableRow: ({ children }: { children: React.ReactNode }) => (
    <tr>{children}</tr>
  ),
}));

type Row = { id: string; name: string; status: string };
const columns: AdminTableColumn<Row>[] = [
  { key: "name", header: "Nome" },
  {
    key: "status",
    header: "Status",
    render: (row) => <strong>{row.status}</strong>,
  },
];
const rows: Row[] = [{ id: "p1", name: "Produto 1", status: "Publicado" }];

describe("AdminDataTable", () => {
  it("renders column values and a custom cell renderer", () => {
    render(
      <AdminDataTable
        columns={columns}
        data={rows}
        keyExtractor={(row) => row.id}
      />,
    );
    expect(
      screen.getByRole("columnheader", { name: "Nome" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Produto 1" })).toBeInTheDocument();
    expect(
      screen.getByRole("cell", { name: "Publicado" }).querySelector("strong"),
    ).toBeInTheDocument();
  });

  it("shows error, loading, and empty states without rendering the table", () => {
    const { rerender, container } = render(
      <AdminDataTable
        columns={columns}
        data={[]}
        keyExtractor={(row) => row.id}
        error="Falha ao carregar"
      />,
    );
    expect(screen.getByText("Falha ao carregar")).toBeInTheDocument();
    expect(container.querySelector("table")).toBeNull();
    rerender(
      <AdminDataTable
        columns={columns}
        data={[]}
        keyExtractor={(row) => row.id}
        isLoading
      />,
    );
    expect(
      screen.getByRole("status", { name: "Carregando tabela" }),
    ).toBeInTheDocument();
    rerender(
      <AdminDataTable
        columns={columns}
        data={[]}
        keyExtractor={(row) => row.id}
        emptyTitle="Sem produtos"
        emptyDescription="Cadastre o primeiro."
      />,
    );
    expect(screen.getByText("Sem produtos")).toBeInTheDocument();
    expect(screen.getByText("Cadastre o primeiro.")).toBeInTheDocument();
  });

  it("composes toolbar, action, result count and page navigation", () => {
    const onPageChange = vi.fn();
    render(
      <AdminDataTable
        columns={columns}
        data={rows}
        keyExtractor={(row) => row.id}
        toolbar={<input aria-label="Pesquisar" />}
        action={<button type="button">Novo</button>}
        pagination={{ page: 1, pageSize: 10, total: 1, onPageChange }}
      />,
    );
    expect(
      screen.getByRole("textbox", { name: "Pesquisar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Novo" })).toBeInTheDocument();
    expect(screen.getByText("1 resultado")).toBeInTheDocument();
  });

  it("reorders rows optimistically and reports the new canonical order", async () => {
    const onMove = vi.fn(async () => {});
    const data = [...rows, { id: "p2", name: "Produto 2", status: "Rascunho" }];
    render(
      <AdminDataTable
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        reorder={{ onMove, getLabel: (row) => row.name }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Manter ordem" }));
    fireEvent.click(screen.getByRole("button", { name: "Soltar fora" }));
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Mover primeiro" }));
    await waitFor(() =>
      expect(onMove).toHaveBeenCalledWith({
        item: data[0],
        fromIndex: 0,
        toIndex: 1,
        items: [data[1], data[0]],
      }),
    );
  });

  it("restores the previous order when the reorder request fails", async () => {
    const onMove = vi.fn(async () => {
      throw new Error("offline");
    });
    const data = [...rows, { id: "p2", name: "Produto 2", status: "Rascunho" }];
    render(
      <AdminDataTable
        columns={columns}
        data={data}
        keyExtractor={(row) => row.id}
        reorder={{ onMove }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mover primeiro" }));
    await waitFor(() => expect(onMove).toHaveBeenCalledOnce());
    await waitFor(() => {
      const rowTexts = screen
        .getAllByRole("row")
        .slice(1)
        .map((row) => row.textContent);
      expect(rowTexts[0]).toContain("Produto 1");
      expect(rowTexts[1]).toContain("Produto 2");
    });
  });
});
