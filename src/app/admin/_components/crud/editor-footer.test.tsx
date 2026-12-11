import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";
import { EditorFooter } from "./editor-footer";

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({ render }: { render: React.ReactElement }) => render,
  DropdownMenuContent: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
    disabled,
  }: React.PropsWithChildren<{
    onClick: () => void;
    disabled?: boolean;
  }>) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr />,
}));
vi.mock("./admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({
    open,
    title,
    description,
    confirmLabel,
    isPending,
    onConfirm,
    onCancel,
  }: {
    open: boolean;
    title: string;
    description?: string;
    confirmLabel: string;
    isPending?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        <p>{description}</p>
        <button type="button" disabled={isPending} onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    ) : null,
}));

describe("EditorFooter", () => {
  it("renders navigation and status without an empty actions menu", () => {
    const onBack = vi.fn();
    const onPrimary = vi.fn();
    render(
      <EditorFooter
        onBack={onBack}
        statusText="Salvo às 14:32"
        onPrimary={onPrimary}
        primaryLabel="Publicar"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(onPrimary).toHaveBeenCalledOnce();
    expect(screen.getByText("Salvo às 14:32")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ações" }),
    ).not.toBeInTheDocument();
  });

  it("runs ordered menu and secondary actions and confirms deletion", async () => {
    const onSaveDraft = vi.fn();
    const onPreview = vi.fn();
    const onSecondary = vi.fn();
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const onPrimary = vi.fn();
    render(
      <EditorFooter
        saveDraftAction={{
          key: "draft",
          label: "Salvar rascunho",
          onClick: onSaveDraft,
        }}
        extraMenuActions={[
          {
            key: "disabled",
            label: "Indisponível",
            onClick: vi.fn(),
            disabled: true,
          },
          { key: "extra", label: "Revisar", onClick: onPreview },
        ]}
        previewAction={{
          key: "preview",
          label: "Ver no site",
          onClick: onPreview,
        }}
        secondaryAction={{
          key: "back",
          label: "Salvar sem publicar",
          onClick: onSecondary,
        }}
        deleteAction={{
          label: "Excluir",
          confirmTitle: "Excluir produto?",
          confirmDescription: "Esta ação não pode ser desfeita.",
          onConfirm: onDelete,
        }}
        onPrimary={onPrimary}
        primaryLabel="Publicar"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    fireEvent.click(screen.getByRole("button", { name: "Ver no site" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar sem publicar" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(onSaveDraft).toHaveBeenCalledOnce();
    expect(onPreview).toHaveBeenCalledTimes(2);
    expect(onSecondary).toHaveBeenCalledOnce();
    expect(onPrimary).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Indisponível" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Excluir produto?");
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Esta ação não pode ser desfeita.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    fireEvent.click(screen.getByRole("button", { name: "Sim, excluir" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledOnce());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("disables menu actions and secondary controls while the primary action is busy", () => {
    render(
      <EditorFooter
        previewAction={{
          key: "preview",
          label: "Ver no site",
          onClick: vi.fn(),
        }}
        secondaryAction={{
          key: "back",
          label: "Salvar sem publicar",
          onClick: vi.fn(),
        }}
        deleteAction={{
          label: "Excluir",
          confirmTitle: "Excluir produto?",
          onConfirm: vi.fn(),
        }}
        onPrimary={vi.fn()}
        primaryLabel="Salvando…"
        isPrimaryLoading
      />,
    );

    expect(screen.getByRole("button", { name: "Ver no site" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Salvar sem publicar" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Excluir" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
  });
});
