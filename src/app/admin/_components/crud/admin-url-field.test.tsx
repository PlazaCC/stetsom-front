import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminUrlField } from "./admin-url-field";

describe("AdminUrlField", () => {
  it("validates HTTPS URLs after blur and notifies the parent", () => {
    const onValidationChange = vi.fn();
    render(
      <AdminUrlField
        label="Link da publicação"
        value="http://http.com"
        onChange={vi.fn()}
        onValidationChange={onValidationChange}
      />,
    );

    const input = screen.getByLabelText("Link da publicação");
    expect(screen.queryByText(/URL HTTPS válida/)).not.toBeInTheDocument();
    fireEvent.blur(input);

    expect(screen.getByText(/URL HTTPS válida/)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(onValidationChange).toHaveBeenCalledWith(
      "Informe uma URL HTTPS válida, começando com https://.",
    );
  });

  it("accepts HTTPS, allows opted-in internal routes, and clears server errors on edit", () => {
    const onClearError = vi.fn();
    const onChange = vi.fn();
    const { rerender } = render(
      <AdminUrlField
        label="Link da publicação"
        value="https://http.com"
        onChange={onChange}
        error="Campo: valor inválido."
        onClearError={onClearError}
      />,
    );

    const input = screen.getByLabelText("Link da publicação");
    expect(input).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(input, { target: { value: "https://instagram.com/p/a" } });
    expect(onClearError).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith("https://instagram.com/p/a");

    rerender(
      <AdminUrlField
        label="Link interno"
        value="/sobre"
        onChange={vi.fn()}
        allowRelative
      />,
    );
    fireEvent.blur(screen.getByLabelText("Link interno"));
    expect(screen.queryByText(/URL HTTPS válida/)).not.toBeInTheDocument();
  });
});
