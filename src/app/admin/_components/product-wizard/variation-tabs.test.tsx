import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { WizardVariation } from "./wizard-store";
import { VariationTabs } from "./variation-tabs";

const variations: WizardVariation[] = [
  { id: "v1", label: "1 Ohm", order: 0, specs: [] },
  { id: "v2", label: "2 Ohm", order: 1, specs: [] },
];

describe("VariationTabs", () => {
  it("lets editors switch, rename, add and remove variations", () => {
    const onSelect = vi.fn();
    const onRename = vi.fn();
    const onRemove = vi.fn();
    const onAdd = vi.fn();
    const onClearError = vi.fn();
    render(
      <VariationTabs
        variations={variations}
        activeId="v1"
        onSelect={onSelect}
        onRename={onRename}
        onRemove={onRemove}
        onAdd={onAdd}
        onClearError={onClearError}
      />,
    );

    expect(
      screen.getByRole("textbox", { name: "Nome da variação" }),
    ).toHaveValue("1 Ohm");
    fireEvent.change(
      screen.getByRole("textbox", { name: "Nome da variação" }),
      {
        target: { value: "1 Ohm revisado" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "2 Ohm" }));
    fireEvent.click(screen.getByRole("button", { name: "Remover variação" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar variação" }));

    expect(onClearError).toHaveBeenCalledWith("variants.0.name");
    expect(onRename).toHaveBeenCalledWith("v1", "1 Ohm revisado");
    expect(onSelect).toHaveBeenCalledWith("v2");
    expect(onRemove).toHaveBeenCalledWith("v1");
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("shows validation on the affected variation and prevents removing the last one", () => {
    render(
      <VariationTabs
        variations={[variations[0]!]}
        activeId="v1"
        onSelect={vi.fn()}
        onRename={vi.fn()}
        onRemove={vi.fn()}
        onAdd={vi.fn()}
        errors={{ "variants.0.name": "Informe um nome." }}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Informe um nome.");
    expect(
      screen.getByRole("textbox", { name: "Nome da variação" }),
    ).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.queryByRole("button", { name: "Remover variação" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Adicionar variação" }),
    ).toBeInTheDocument();
  });
});
