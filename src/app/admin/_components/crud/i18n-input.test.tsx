import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nInput } from "./i18n-input";

describe("I18nInput", () => {
  it("shows one locale field at a time and preserves other translations", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <I18nInput
        label="Nome"
        value={{ pt: "Nome", en: "Name" }}
        onChange={onChange}
      />,
    );

    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getByRole("textbox")).toHaveValue("Nome");

    fireEvent.click(screen.getByRole("tab", { name: /EN/ }));
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getByRole("textbox")).toHaveValue("Name");

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Amplifier" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ pt: "Nome", en: "Amplifier" });
    rerender(
      <I18nInput
        label="Nome"
        value={{ pt: "Nome", en: "Amplifier" }}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: /PT/ }));
    expect(screen.getByRole("textbox")).toHaveValue("Nome");
  });

  it("keeps locale selectors independent across translated fields", () => {
    const onNameChange = vi.fn();
    const onSlugChange = vi.fn();
    const name = { pt: "Amplificador", en: "Amplifier" };
    const slug = { pt: "amplificador", en: "amplifier" };
    render(
      <>
        <I18nInput label="Nome" value={name} onChange={onNameChange} />
        <I18nInput label="Path público" value={slug} onChange={onSlugChange} />
      </>,
    );

    expect(screen.getAllByRole("tablist")).toHaveLength(2);
    expect(
      screen.getByRole("tablist", { name: "Idioma de Nome" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tablist", { name: "Idioma de Path público" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Amplificador",
    );
    expect(screen.getByRole("textbox", { name: "Path público" })).toHaveValue(
      "amplificador",
    );

    fireEvent.click(
      within(screen.getByRole("tablist", { name: "Idioma de Nome" })).getByRole(
        "tab",
        { name: /EN/ },
      ),
    );
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Amplifier",
    );
    expect(screen.getByRole("textbox", { name: "Path público" })).toHaveValue(
      "amplificador",
    );
  });

  it("keeps translated URL and multiline fields accessible while clearing optional locales", () => {
    const onChange = vi.fn();
    const onClearError = vi.fn();
    const editorControlRef = vi.fn();
    const value = { pt: "https://exemplo.test", en: "https://example.test" };
    const view = render(
      <I18nInput
        label="Site"
        value={value}
        onChange={onChange}
        onClearError={onClearError}
        fieldPath="website"
        type="url"
        required
        errors={{ en: "Informe uma URL válida." }}
      />,
    );

    expect(screen.getByRole("textbox")).toHaveAttribute("type", "url");
    expect(screen.getByRole("textbox")).toBeRequired();
    fireEvent.click(screen.getByRole("tab", { name: /EN/ }));
    expect(screen.getByRole("textbox")).toHaveAttribute(
      "aria-describedby",
      "website.en-error",
    );
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "" },
    });
    expect(onClearError).toHaveBeenCalledWith("en");
    expect(onChange).toHaveBeenLastCalledWith({
      pt: "https://exemplo.test",
      en: undefined,
    });

    view.rerender(
      <I18nInput
        label="Descrição"
        value={{ pt: "Descrição" }}
        onChange={onChange}
        multiline
        availableLocales={["pt", "en", "es"]}
        editorField="description"
        editorControlRef={editorControlRef}
        invalid={{ en: true }}
      />,
    );
    const textarea = screen.getByRole("textbox");
    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea).toHaveAttribute("data-editor-focus", "true");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea).not.toBeRequired();
    expect(editorControlRef).toHaveBeenCalledWith(textarea);
  });
});
