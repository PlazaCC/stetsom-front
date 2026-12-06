import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AvailableLocalesField } from "./available-locales-field";

vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    disabled,
    onCheckedChange,
    "aria-label": label,
  }: {
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      aria-label={label}
      role="switch"
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));

describe("AvailableLocalesField", () => {
  it("requires at least one language and reports selected locales", () => {
    const onChange = vi.fn();
    render(
      <AvailableLocalesField
        value={["pt"]}
        description="Idiomas em que o conteúdo aparece."
        onChange={onChange}
      />,
    );

    expect(
      screen.getByText("Idiomas em que o conteúdo aparece."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Disponível em Português" }),
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("switch", { name: "Disponível em Inglês" }),
    );
    expect(onChange).toHaveBeenCalledWith(["pt", "en"]);
  });
});
