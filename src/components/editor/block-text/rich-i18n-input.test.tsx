import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { I18nString } from "@/api/stetsom/model";

vi.mock("./block-text-editor", () => ({
  BlockTextEditor: ({
    label,
    initialContent,
    onChange,
  }: {
    label: string;
    initialContent: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-label={label}
      defaultValue={initialContent}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

import { RichI18nInput } from "./rich-i18n-input";

describe("RichI18nInput", () => {
  it("edits one locale at a time and preserves the other rich translations", () => {
    const onChange = vi.fn();
    const value: I18nString = {
      pt: "<p>Texto</p>",
      en: "<p>Text</p>",
      es: "<p>Texto ES</p>",
    };

    render(
      <RichI18nInput
        label="Conteúdo"
        variant="description"
        value={value}
        onChange={onChange}
      />,
    );

    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Conteúdo (PT)" })).toHaveValue(
      "<p>Texto</p>",
    );

    fireEvent.click(screen.getByRole("tab", { name: /EN/ }));
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Conteúdo (EN)" })).toHaveValue(
      "<p>Text</p>",
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Conteúdo (EN)" }), {
      target: { value: "<p>Amplifier</p>" },
    });

    expect(onChange).toHaveBeenLastCalledWith({
      ...value,
      en: "<p>Amplifier</p>",
    });
  });

  it("follows a shared locale selector without rendering another tab strip", () => {
    const onChange = vi.fn();
    const onLocaleChange = vi.fn();
    const value: I18nString = { pt: "<p>Texto</p>", en: "<p>Text</p>" };
    const { rerender } = render(
      <RichI18nInput
        label="Conteúdo"
        variant="description"
        value={value}
        activeLocale="pt"
        showLocaleTabs={false}
        onLocaleChange={onLocaleChange}
        onChange={onChange}
      />,
    );

    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Conteúdo (PT)" })).toHaveValue(
      "<p>Texto</p>",
    );
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();

    rerender(
      <RichI18nInput
        label="Conteúdo"
        variant="description"
        value={value}
        activeLocale="en"
        showLocaleTabs={false}
        onLocaleChange={onLocaleChange}
        onChange={onChange}
      />,
    );
    expect(screen.getByRole("textbox", { name: "Conteúdo (EN)" })).toHaveValue(
      "<p>Text</p>",
    );
  });
});
