import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminReorderField } from "./admin-reorder-field";

type ReorderItem = { id: string; title: string };

vi.mock("./admin-form-field", () => ({
  AdminFormField: ({
    label,
    children,
  }: {
    label: string;
    children: React.ReactNode;
  }) => (
    <div>
      <span>{label}</span>
      {children}
    </div>
  ),
}));
vi.mock("./admin-reorder-dialog", () => ({
  AdminReorderDialog: ({
    open,
    title,
    items,
    onSave,
    movableItemId,
    onOpenChange,
  }: {
    open: boolean;
    title: string;
    movableItemId: string;
    items: ReorderItem[];
    onSave: (items: ReorderItem[]) => Promise<void>;
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div role="dialog" aria-label={title} data-movable={movableItemId}>
        <button type="button" onClick={() => onOpenChange(false)}>
          Fechar
        </button>
        <button type="button" onClick={() => void onSave([...items].reverse())}>
          Salvar posição
        </button>
      </div>
    ) : null,
}));

const items: ReorderItem[] = [
  { id: "a", title: "Primeiro" },
  { id: "b", title: "Segundo" },
];

describe("AdminReorderField", () => {
  it("shows the selected item's position and applies reorder only to the form", async () => {
    const onChange = vi.fn();
    render(
      <AdminReorderField
        label="Posição"
        currentItemId="b"
        items={items}
        getId={(item) => item.id}
        renderItem={(item) => <span>{item.title}</span>}
        onChange={onChange}
      />,
    );
    const trigger = screen.getByRole("button", { name: /2 de 2/ });
    expect(trigger).toBeEnabled();
    fireEvent.click(trigger);
    expect(
      screen.getByRole("dialog", { name: "Alterar posição" }),
    ).toHaveAttribute("data-movable", "b");
    fireEvent.click(screen.getByRole("button", { name: "Salvar posição" }));
    expect(onChange).toHaveBeenCalledWith([...items].reverse());
  });

  it("disables position changes when the current item is missing or the list is too short", () => {
    const props = {
      label: "Posição",
      currentItemId: "missing",
      items,
      getId: (item: { id: string }) => item.id,
      renderItem: (item: { id: string }) => <span>{item.id}</span>,
      onChange: vi.fn(),
    };
    const { rerender } = render(<AdminReorderField {...props} />);
    expect(
      screen.getByRole("button", { name: /Posição indisponível/ }),
    ).toBeDisabled();
    rerender(
      <AdminReorderField {...props} currentItemId="a" items={[items[0]!]} />,
    );
    expect(screen.getByRole("button", { name: /1 de 1/ })).toBeDisabled();
  });
});
