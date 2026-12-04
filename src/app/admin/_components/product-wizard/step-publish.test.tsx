import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StepPublish } from "./step-publish";
import { initWizardState, type WizardState } from "./wizard-store";

vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    disabled,
    onCheckedChange,
  }: {
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
  }) => (
    <input
      role="switch"
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));

describe("product publish settings", () => {
  it("requires each translated product name before enabling that locale", () => {
    const dispatch = vi.fn();
    const state: WizardState = {
      ...initWizardState("create"),
      name: { pt: "Produto", en: "" },
      available_locales: ["pt"],
    };
    const { rerender } = render(
      <StepPublish state={state} dispatch={dispatch} />,
    );
    const switches = screen.getAllByRole("switch");
    expect(switches[0]).toBeDisabled();
    expect(switches[1]).toBeDisabled();
    expect(screen.getByText(/preencha o nome em inglês/i)).toBeInTheDocument();

    const translated: WizardState = {
      ...state,
      name: { pt: "Produto", en: "Product" },
    };
    rerender(<StepPublish state={translated} dispatch={dispatch} />);
    const availableLocales = screen.getAllByRole("switch");
    fireEvent.click(availableLocales[1]!);
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { available_locales: ["pt", "en"] },
    });
  });

  it("keeps one language selected and dispatches date, status, and export changes", () => {
    const dispatch = vi.fn();
    const state: WizardState = {
      ...initWizardState("edit"),
      available_locales: ["en"],
      name: { pt: "", en: "Speaker" },
      is_discontinued: false,
      is_export: false,
      variations: [],
    };
    render(<StepPublish state={state} dispatch={dispatch} compact />);
    const switches = screen.getAllByRole("switch");
    expect(switches[0]).toBeDisabled();
    expect(switches[1]).toBeDisabled();
    expect(
      screen.getByText("— pelo menos um idioma é obrigatório"),
    ).toBeInTheDocument();
    fireEvent.change(
      document.querySelector<HTMLInputElement>('input[type="date"]')!,
      { target: { value: "2026-12-31" } },
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { launch_date: "2026-12-31" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Descontinuado" }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { is_discontinued: true },
    });
    fireEvent.click(
      screen
        .getByText("Disponível para exportação")
        .closest("label")!
        .querySelector("input")!,
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { is_export: true },
    });
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
