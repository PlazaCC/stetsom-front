import { fireEvent, render, screen, within } from "@testing-library/react";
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

  it("keeps rich field locale selectors independent", () => {
    const onDescriptionChange = vi.fn();
    const onTermsChange = vi.fn();
    const description: I18nString = {
      pt: "<p>Descrição</p>",
      en: "<p>Description</p>",
    };
    const terms: I18nString = { pt: "<p>Termos</p>", en: "<p>Terms</p>" };
    render(
      <>
        <RichI18nInput
          label="Descrição"
          variant="description"
          value={description}
          onChange={onDescriptionChange}
        />
        <RichI18nInput
          label="Termos"
          variant="description"
          value={terms}
          onChange={onTermsChange}
        />
      </>,
    );

    expect(screen.getAllByRole("tablist")).toHaveLength(2);
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Descrição" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    expect(screen.getByRole("textbox", { name: "Descrição (EN)" })).toHaveValue(
      "<p>Description</p>",
    );
    expect(screen.getByRole("textbox", { name: "Termos (PT)" })).toHaveValue(
      "<p>Termos</p>",
    );
  });
});
