import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminRowAction, AdminRowActions } from "./admin-row-actions";

describe("AdminRowActions", () => {
  it("groups actions and applies the destructive variant to a button", () => {
    const onClick = vi.fn();
    const { container } = render(
      <AdminRowActions className="table-actions">
        <AdminRowAction onClick={onClick}>Editar</AdminRowAction>
        <AdminRowAction variant="destructive" onClick={onClick}>
          Excluir
        </AdminRowAction>
      </AdminRowActions>,
    );

    expect(container.firstElementChild).toHaveClass("table-actions");
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("respects disabled actions and gives external links safe defaults", () => {
    render(
      <>
        <AdminRowAction disabled onClick={vi.fn()}>
          Salvar
        </AdminRowAction>
        <AdminRowAction href="https://example.com" target="_blank">
          Ver página
        </AdminRowAction>
      </>,
    );

    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Ver página" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });
});
