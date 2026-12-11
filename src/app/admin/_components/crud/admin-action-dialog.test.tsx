import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminActionDialog } from "./admin-action-dialog";

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    open,
    onOpenChange,
    children,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children: React.ReactNode;
  }) =>
    open ? (
      <div role="dialog">
        <button type="button" onClick={() => onOpenChange(false)}>
          Solicitar fechamento
        </button>
        {children}
      </div>
    ) : null,
  DialogContent: ({
    children,
    showCloseButton,
  }: React.PropsWithChildren<{ showCloseButton: boolean }>) => (
    <section data-close-button={String(showCloseButton)}>{children}</section>
  ),
  DialogBody: ({ children, ...props }: React.PropsWithChildren) => (
    <div data-slot="dialog-body" {...props}>
      {children}
    </div>
  ),
  DialogFooter: ({ children, ...props }: React.PropsWithChildren) => (
    <footer data-slot="dialog-footer" {...props}>
      {children}
    </footer>
  ),
  DialogHeader: ({ children }: React.PropsWithChildren) => (
    <header>{children}</header>
  ),
  DialogDescription: ({ children }: React.PropsWithChildren) => (
    <p>{children}</p>
  ),
  DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
}));

describe("AdminActionDialog", () => {
  it("renders a simple dialog without a footer when there are no actions", () => {
    render(
      <AdminActionDialog
        open
        onOpenChange={vi.fn()}
        title="Editar página"
        description="Atualize os dados."
      >
        <p>Formulário</p>
      </AdminActionDialog>,
    );

    expect(
      screen.getByRole("heading", { name: "Editar página" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Atualize os dados.")).toBeInTheDocument();
    expect(
      screen.getByRole("dialog").querySelector("[data-slot='dialog-footer']"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Formulário")).toBeInTheDocument();
  });

  it("prevents closing while pending and shows the primary loading state", () => {
    const onOpenChange = vi.fn();
    const onSave = vi.fn();
    render(
      <AdminActionDialog
        open
        onOpenChange={onOpenChange}
        title="Salvar alterações"
        primaryAction={{
          label: "Salvar",
          loadingLabel: "Salvando…",
          onClick: onSave,
          isLoading: true,
        }}
      >
        <p>Campos</p>
      </AdminActionDialog>,
    );

    expect(
      screen.getByRole("button", { name: "Solicitar fechamento" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
    expect(screen.getByRole("dialog").querySelector("section")).toHaveAttribute(
      "data-close-button",
      "false",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Solicitar fechamento" }),
    );
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Salvando…" }));
    expect(onSave).not.toHaveBeenCalled();
  });

  it("runs actions and forwards a close request when idle", () => {
    const onOpenChange = vi.fn();
    const onCancel = vi.fn();
    const onSave = vi.fn();
    render(
      <AdminActionDialog
        open
        onOpenChange={onOpenChange}
        title="Confirmar publicação"
        showCloseButton={false}
        cancelAction={{ label: "Cancelar", onClick: onCancel }}
        primaryAction={{ label: "Publicar", onClick: onSave }}
      >
        <p>Revisão</p>
      </AdminActionDialog>,
    );

    expect(screen.getByRole("dialog").querySelector("section")).toHaveAttribute(
      "data-close-button",
      "false",
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Solicitar fechamento" }),
    );
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onSave).toHaveBeenCalledOnce();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
