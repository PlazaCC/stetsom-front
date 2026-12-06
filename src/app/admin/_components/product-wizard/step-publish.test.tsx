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
  it("keeps publication details without the locale selector", () => {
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
    expect(screen.queryByText("Publicar nos idiomas")).not.toBeInTheDocument();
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
