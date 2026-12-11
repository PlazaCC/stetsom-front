import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DateTimePicker } from "./date-time-picker";
import { dateTimeToLocalParts } from "./date-time-picker";
import { combineLaunchDate } from "@/app/admin/_components/product-wizard/wizard-store";

describe("date and time conversion", () => {
  it("shows an instant as local date and time in the selected timezone", () => {
    expect(
      dateTimeToLocalParts("2026-12-01T12:00:00.000Z", "America/Sao_Paulo"),
    ).toEqual({ date: "2026-12-01", time: "09:00" });
  });

  it("rejects local times that do not exist during a timezone transition", () => {
    expect(() =>
      combineLaunchDate("2026-03-08", "02:30", "America/New_York"),
    ).toThrow();
  });

  it("updates an instant through the shared shadcn time input", () => {
    const onChange = vi.fn();
    render(
      <DateTimePicker
        label="Início"
        value="2026-12-01T12:00:44.123Z"
        timeZone="America/Sao_Paulo"
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByLabelText("Horário de Início"), {
      target: { value: "10:00" },
    });

    expect(onChange).toHaveBeenCalledWith("2026-12-01T13:00:44.123Z");
  });

  it("opens and moves calendar focus with the keyboard", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DateTimePicker
        label="Início"
        value="2026-12-01T12:00:44.123Z"
        timeZone="America/Sao_Paulo"
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Início:/ });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("grid")).toBeInTheDocument();
    await user.keyboard("{Tab}{Tab}");
    const focusedDay = document.activeElement;
    expect(focusedDay).toHaveAttribute("data-day");
    expect(onChange).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });

  it("clears optional values and reports malformed saved instants", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DateTimePicker
        label="Fim"
        value="2026-12-01T12:00:00.000Z"
        timeZone="America/Sao_Paulo"
        clearable
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Limpar Fim" }));
    expect(onChange).toHaveBeenCalledWith("");

    rerender(
      <DateTimePicker
        label="Fim"
        value="invalid"
        timeZone="America/Sao_Paulo"
        clearable
        onChange={onChange}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Fim: Data inválida" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("são inválidas");
  });

  it("rejects a nonexistent local time and accepts a valid replacement", () => {
    const onChange = vi.fn();
    render(
      <DateTimePicker
        label="Início"
        value="2026-03-08T06:30:00.000Z"
        timeZone="America/New_York"
        onChange={onChange}
      />,
    );

    const time = screen.getByLabelText("Horário de Início");
    fireEvent.change(time, { target: { value: "02:30" } });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Esse horário não existe",
    );
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(time, { target: { value: "03:30" } });
    expect(onChange).toHaveBeenLastCalledWith("2026-03-08T07:30:00.000Z");
  });

  it("rejects an ambiguous local time during the fall DST transition", () => {
    const onChange = vi.fn();
    render(
      <DateTimePicker
        label="Início"
        value="2026-11-01T14:30:00.000Z"
        timeZone="America/New_York"
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByLabelText("Horário de Início"), {
      target: { value: "01:30" },
    });
    expect(screen.getByRole("alert")).toHaveTextContent("ocorre duas vezes");
    expect(onChange).not.toHaveBeenCalled();
  });
});
