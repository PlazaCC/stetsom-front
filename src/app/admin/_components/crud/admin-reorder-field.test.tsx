import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminReorderField } from "./admin-reorder-field";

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
    movableItemId,
    onOpenChange,
  }: {
    open: boolean;
    title: string;
    movableItemId: string;
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div role="dialog" aria-label={title} data-movable={movableItemId}>
        <button type="button" onClick={() => onOpenChange(false)}>
          Fechar
        </button>
      </div>
    ) : null,
}));

const items = [
  { id: "a", title: "Primeiro" },
  { id: "b", title: "Segundo" },
];

describe("AdminReorderField", () => {
  it("shows the selected item's one-based position and opens its reorder dialog", () => {
    render(
      <AdminReorderField
        label="Posição"
        currentItemId="b"
        items={items}
        getId={(item) => item.id}
        renderItem={(item) => <span>{item.title}</span>}
        onSave={vi.fn().mockResolvedValue(undefined)}
      />,
    );
    const trigger = screen.getByRole("button", { name: /2 de 2/ });
    expect(trigger).toBeEnabled();
    fireEvent.click(trigger);
    expect(
      screen.getByRole("dialog", { name: "Alterar posição" }),
    ).toHaveAttribute("data-movable", "b");
  });

  it("disables position changes when the current item is missing or the list is too short", () => {
    const props = {
      label: "Posição",
      currentItemId: "missing",
      items,
      getId: (item: { id: string }) => item.id,
      renderItem: (item: { id: string }) => <span>{item.id}</span>,
      onSave: vi.fn().mockResolvedValue(undefined),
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
