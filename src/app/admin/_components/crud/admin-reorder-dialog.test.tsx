import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminReorderDialog } from "./admin-reorder-dialog";

vi.mock("./admin-action-dialog", () => ({
  AdminActionDialog: ({
    open,
    title,
    children,
    cancelAction,
    primaryAction,
  }: {
    open: boolean;
    title: string;
    children: React.ReactNode;
    cancelAction: { label: string; onClick: () => void; disabled?: boolean };
    primaryAction: {
      label: string;
      onClick: () => void;
      disabled?: boolean;
      isLoading?: boolean;
      loadingLabel?: string;
    };
  }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        {children}
        <button
          type="button"
          disabled={cancelAction.disabled}
          onClick={cancelAction.onClick}
        >
          {cancelAction.label}
        </button>
        <button
          type="button"
          disabled={primaryAction.disabled}
          onClick={primaryAction.onClick}
        >
          {primaryAction.isLoading
            ? primaryAction.loadingLabel
            : primaryAction.label}
        </button>
      </div>
    ) : null,
}));
vi.mock("./admin-reorder-list", () => ({
  AdminReorderList: ({
    items,
    onReorder,
    renderItem,
  }: {
    items: { id: string; title: string }[];
    onReorder: (items: { id: string; title: string }[]) => void;
    renderItem: (
      item: { id: string; title: string },
      meta: { position: number; isCurrent: boolean },
    ) => React.ReactNode;
  }) => (
    <div>
      {items.map((item, index) => (
        <div key={item.id}>
          {renderItem(item, { position: index + 1, isCurrent: false })}
        </div>
      ))}
      <button type="button" onClick={() => onReorder([...items].reverse())}>
        Trocar ordem
      </button>
    </div>
  ),
}));

const items = [
  { id: "a", title: "Primeiro" },
  { id: "b", title: "Segundo" },
];

describe("AdminReorderDialog", () => {
  it("saves an edited order and closes only after success", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();
    render(
      <AdminReorderDialog
        open
        onOpenChange={onOpenChange}
        title="Ordenar banners"
        items={items}
        getId={(item) => item.id}
        renderItem={(item) => <span>{item.title}</span>}
        onSave={onSave}
      />,
    );

    expect(screen.getByRole("button", { name: "Salvar ordem" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Trocar ordem" }));
    expect(screen.getByRole("button", { name: "Salvar ordem" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar ordem" }));

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith([...items].reverse()),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps the dialog open after a failed save and allows cancelling the draft", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("offline"));
    const onOpenChange = vi.fn();
    render(
      <AdminReorderDialog
        open
        onOpenChange={onOpenChange}
        title="Ordenar banners"
        items={items}
        getId={(item) => item.id}
        renderItem={(item) => <span>{item.title}</span>}
        onSave={onSave}
        saveLabel="Salvar nova ordem"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Trocar ordem" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar nova ordem" }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
