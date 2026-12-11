import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminReorderList } from "./admin-reorder-list";

vi.mock("./sortable-list", () => ({
  SortableList: ({
    items,
    onReorder,
    renderItem,
    isItemDraggable,
  }: {
    items: { id: string; title: string }[];
    onReorder: (items: { id: string; title: string }[]) => void;
    renderItem: (
      item: { id: string; title: string },
      handle: React.ReactNode,
      controls: {
        position: number;
        isDragging: boolean;
        canMoveUp: boolean;
        canMoveDown: boolean;
        moveUp: () => void;
        moveDown: () => void;
      },
    ) => React.ReactNode;
    isItemDraggable?: (item: { id: string; title: string }) => boolean;
  }) => (
    <div>
      {items.map((item, index) => (
        <div key={item.id}>
          {renderItem(item, <button type="button">Alça de arrasto</button>, {
            position: index + 1,
            isDragging: false,
            canMoveUp: index > 0,
            canMoveDown: index < items.length - 1,
            moveUp: () =>
              onReorder([
                items[index - 1]!,
                item,
                ...items.filter(
                  (entry) =>
                    entry.id !== item.id && entry.id !== items[index - 1]!.id,
                ),
              ]),
            moveDown: () =>
              onReorder([
                ...items.filter(
                  (entry) =>
                    entry.id !== item.id && entry.id !== items[index + 1]!.id,
                ),
                items[index + 1]!,
                item,
              ]),
          })}
          {isItemDraggable && (
            <span>{isItemDraggable(item) ? "Movível" : "Alvo"}</span>
          )}
        </div>
      ))}
      <button type="button" onClick={() => onReorder([...items].reverse())}>
        Reordenar pelo arrasto
      </button>
    </div>
  ),
}));

const items = [
  { id: "a", title: "Primeiro" },
  { id: "b", title: "Segundo" },
];

describe("AdminReorderList", () => {
  it("announces the new position and limits movement to the selected record", () => {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
    const onReorder = vi.fn();
    render(
      <AdminReorderList
        items={items}
        getId={(item) => item.id}
        movableItemId="b"
        onReorder={onReorder}
        renderItem={(item, meta) => (
          <span>
            {meta.position}. {item.title}
          </span>
        )}
      />,
    );

    expect(screen.getByText("1. Primeiro")).toBeInTheDocument();
    expect(screen.getByText("Movível")).toBeInTheDocument();
    expect(screen.getByText("Alvo")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Mover item da posição 2 para cima" }),
    );
    expect(onReorder).toHaveBeenCalledOnce();
    fireEvent.click(
      screen.getByRole("button", { name: "Reordenar pelo arrasto" }),
    );
    expect(onReorder).toHaveBeenLastCalledWith([...items].reverse());
    expect(screen.getByText("Item movido para a posição 1.")).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });
});
