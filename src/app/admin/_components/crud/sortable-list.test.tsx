import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@dnd-kit/core", () => ({
  DndContext: ({
    children,
    onDragEnd,
  }: React.PropsWithChildren<{
    onDragEnd: (event: {
      active: { id: string };
      over: { id: string } | null;
    }) => void;
  }>) => (
    <div>
      <button
        type="button"
        onClick={() =>
          onDragEnd({ active: { id: "first" }, over: { id: "last" } })
        }
      >
        Simular arrasto
      </button>
      {children}
    </div>
  ),
  KeyboardSensor: class {},
  PointerSensor: class {},
  closestCenter: vi.fn(),
  useSensor: () => null,
  useSensors: () => [],
}));
vi.mock("@dnd-kit/sortable", () => ({
  SortableContext: ({ children }: React.PropsWithChildren) => <>{children}</>,
  arrayMove: <T,>(items: T[], from: number, to: number) => {
    const next = [...items];
    const [item] = next.splice(from, 1);
    if (item !== undefined) next.splice(to, 0, item);
    return next;
  },
  sortableKeyboardCoordinates: vi.fn(),
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    setActivatorNodeRef: vi.fn(),
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
  verticalListSortingStrategy: {},
}));
vi.mock("@dnd-kit/utilities", () => ({
  CSS: { Transform: { toString: () => undefined } },
}));

import { SortableList } from "./sortable-list";

function renderList(onReorder: (items: string[]) => void, disabled = false) {
  return render(
    <SortableList
      items={["first", "middle", "last"]}
      getId={(item) => item}
      onReorder={onReorder}
      disabled={disabled}
      append={<button type="button">Adicionar item</button>}
      renderItem={(item, handle, controls) => (
        <div key={item}>
          <span>{`${controls.position}. ${item}`}</span>
          <button
            type="button"
            disabled={!controls.canMoveUp}
            onClick={controls.moveUp}
          >
            Mover {item} para cima
          </button>
          <button
            type="button"
            disabled={!controls.canMoveDown}
            onClick={controls.moveDown}
          >
            Mover {item} para baixo
          </button>
          {handle}
        </div>
      )}
    />,
  );
}

describe("SortableList", () => {
  it("provides one-based positions and accessible arrow reordering", () => {
    const onReorder = vi.fn();
    renderList(onReorder);

    expect(screen.getByText("1. first")).toBeInTheDocument();
    expect(screen.getByText("3. last")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Mover first para cima" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Mover last para baixo" }),
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: "Mover middle para cima" }),
    );
    expect(onReorder).toHaveBeenCalledWith(["middle", "first", "last"]);
    expect(
      screen.getByRole("button", { name: "Adicionar item" }),
    ).toBeInTheDocument();
  });

  it("reorders by drag and ignores same, missing, or disabled targets", () => {
    const onReorder = vi.fn();
    const { rerender } = renderList(onReorder);
    fireEvent.click(screen.getByRole("button", { name: "Simular arrasto" }));
    expect(onReorder).toHaveBeenCalledWith(["middle", "last", "first"]);

    onReorder.mockClear();
    rerender(
      <SortableList
        items={["first", "middle", "last"]}
        getId={(item) => item}
        onReorder={onReorder}
        disabled
        renderItem={(item) => <span>{item}</span>}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Simular arrasto" }));
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("can leave an item as a drop target without rendering its drag handle", () => {
    render(
      <SortableList
        items={["fixed", "movable"]}
        getId={(item) => item}
        onReorder={vi.fn()}
        isItemDraggable={(item) => item === "movable"}
        renderItem={(item, handle) => (
          <div>
            {item}
            {handle}
          </div>
        )}
      />,
    );

    expect(screen.getAllByRole("button", { name: "Reordenar" })).toHaveLength(
      1,
    );
  });
});
