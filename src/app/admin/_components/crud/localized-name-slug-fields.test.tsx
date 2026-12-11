import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocalizedNameSlugFields } from "./localized-name-slug-fields";

describe("LocalizedNameSlugFields", () => {
  it("uses independent locale selectors and preserves each field's translations", () => {
    const setDraft = vi.fn();
    const formErrors = { get: vi.fn(() => undefined), clear: vi.fn() };
    const draft = {
      name: { pt: "Amplificador", en: "Amplifier" },
      slug: { pt: "amplificador", en: "amplifier" },
      extra: "preserved",
    };
    render(
      <LocalizedNameSlugFields
        draft={draft}
        setDraft={setDraft}
        formErrors={formErrors}
        slugPlaceholder="amplifier"
      />,
    );

    expect(screen.getAllByRole("tablist")).toHaveLength(2);
    expect(screen.getAllByRole("tab")).toHaveLength(6);
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    fireEvent.click(
      within(screen.getByRole("tablist", { name: "Idioma de Nome" })).getByRole(
        "tab",
        { name: /EN/ },
      ),
    );
    expect(screen.getByRole("textbox", { name: /Nome/ })).toHaveValue(
      "Amplifier",
    );
    expect(screen.getByRole("textbox", { name: /Path público/ })).toHaveValue(
      "amplificador",
    );
    fireEvent.change(screen.getByRole("textbox", { name: /Nome/ }), {
      target: { value: "Power amplifier" },
    });

    const updateDraft = setDraft.mock.calls[0][0];
    expect(updateDraft(draft)).toEqual({
      ...draft,
      name: { pt: "Amplificador", en: "Power amplifier" },
    });
    expect(formErrors.clear).toHaveBeenCalledWith("name");
    expect(setDraft).toHaveBeenCalledTimes(1);
  });
});
