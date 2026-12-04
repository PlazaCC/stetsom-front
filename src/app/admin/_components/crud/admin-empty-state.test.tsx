import { render, screen } from "@testing-library/react";
import { CircleHelp } from "lucide-react";
import { describe, expect, it } from "vitest";
import { AdminEmptyState } from "./admin-empty-state";

describe("AdminEmptyState", () => {
  it("renders a concise default message without an empty description", () => {
    const { container } = render(<AdminEmptyState />);

    expect(screen.getByText("Nenhum item encontrado")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(container.querySelectorAll("p")).toHaveLength(1);
  });

  it("supports contextual guidance, an action, a custom icon and styling", () => {
    const { container } = render(
      <AdminEmptyState
        title="Nenhum produto"
        description="Ajuste os filtros ou cadastre um produto."
        icon={CircleHelp}
        action={<button type="button">Cadastrar produto</button>}
        className="empty-products"
      />,
    );

    expect(screen.getByText("Nenhum produto")).toBeInTheDocument();
    expect(
      screen.getByText("Ajuste os filtros ou cadastre um produto."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cadastrar produto" }),
    ).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(container.firstElementChild).toHaveClass("empty-products");
  });
});
