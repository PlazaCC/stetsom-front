import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminSearchInput } from "./admin-search-input";

describe("AdminSearchInput", () => {
  it("exposes the search field by its localized placeholder and reports changes", () => {
    const onChange = vi.fn();
    render(
      <AdminSearchInput
        value=""
        onChange={onChange}
        placeholder="Buscar produtos"
      />,
    );

    const input = screen.getByRole("searchbox", { name: "Buscar produtos" });
    fireEvent.change(input, { target: { value: "amplificador" } });

    expect(onChange).toHaveBeenCalledWith("amplificador");
  });

  it("uses the default prompt and forwards wrapper styling", () => {
    const { container } = render(
      <AdminSearchInput
        value="kit"
        onChange={vi.fn()}
        className="toolbar-search"
      />,
    );

    expect(screen.getByRole("searchbox", { name: "Buscar..." })).toHaveValue(
      "kit",
    );
    expect(container.firstElementChild).toHaveClass("toolbar-search");
  });
});
