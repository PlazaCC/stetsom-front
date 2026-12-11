import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrvalApiError } from "@/api/stetsom/orval-client";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import { useApiFormErrors } from "./api-form-errors";

const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (originalScrollIntoView) {
    HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  }
});

describe("useApiFormErrors", () => {
  it("captures API field errors and clears a field with all nested paths", () => {
    const { result } = renderHook(() => useApiFormErrors());
    const apiError = new OrvalApiError(
      422,
      "VALIDATION_ERROR",
      "Revise os campos",
      {
        "name.pt": "Informe o nome.",
        "name.en": "Tradução inválida.",
        slug: "Slug inválido.",
      },
    );

    act(() => result.current.capture(apiError));
    expect(result.current).toMatchObject({
      firstPath: "name.pt",
      errors: {
        "name.pt": "Informe o nome.",
        "name.en": "Tradução inválida.",
        slug: "Slug inválido.",
      },
      has: expect.any(Function),
    });
    expect(result.current.has("name.pt")).toBe(true);
    expect(result.current.hasDescendant("name")).toBe(true);
    expect(result.current.get("slug")).toBe("Slug inválido.");

    act(() => result.current.clear("name"));
    expect(result.current.errors).toEqual({ slug: "Slug inválido." });
    act(() => result.current.clear());
    expect(result.current.errors).toEqual({});
    expect(result.current.firstPath).toBeUndefined();
  });

  it("keeps API errors without field paths visible at form level", () => {
    const { result } = renderHook(() => useApiFormErrors());

    act(() =>
      result.current.capture(
        new OrvalApiError(403, "FORBIDDEN", "Você não tem permissão."),
      ),
    );

    expect(result.current.formMessage).toBe("Você não tem permissão.");
    act(() => result.current.clear());
    expect(result.current.formMessage).toBeUndefined();
  });

  it("focuses and scrolls to the first matching field after capturing an error", () => {
    vi.useFakeTimers();
    const control = document.createElement("input");
    const focus = vi.spyOn(control, "focus");
    const scroll = vi.fn();
    control.scrollIntoView = scroll;
    const querySelector = vi
      .spyOn(document, "querySelector")
      .mockReturnValue(control);
    vi.stubGlobal("CSS", { escape: (value: string) => value });
    const { result } = renderHook(() => useApiFormErrors());

    act(() =>
      result.current.capture(
        new OrvalApiError(422, "VALIDATION_ERROR", "Erro", {
          "name.pt": "Obrigatório",
        }),
      ),
    );
    act(() => vi.runOnlyPendingTimers());

    expect(querySelector).toHaveBeenCalledWith(
      '[name="name.pt"], [data-field-path="name.pt"]',
    );
    expect(focus).toHaveBeenCalledOnce();
    expect(scroll).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
  });

  it("activates and focuses a localized field when its locale is inactive", async () => {
    vi.stubGlobal("CSS", { escape: (value: string) => value });
    HTMLElement.prototype.scrollIntoView = vi.fn();
    let capture: ((error: unknown) => unknown) | undefined;

    function LocalizedFieldHarness() {
      const formErrors = useApiFormErrors();
      capture = formErrors.capture;
      return (
        <I18nInput
          label="Nome"
          fieldPath="name"
          value={{ pt: "Nome", en: "Name" }}
          onChange={() => {}}
          errors={{ en: formErrors.get("name.en") }}
        />
      );
    }

    render(<LocalizedFieldHarness />);
    expect(screen.getByRole("textbox", { name: "Nome" })).toBeInTheDocument();

    act(() =>
      capture?.(
        new OrvalApiError(422, "VALIDATION_ERROR", "Erro", {
          "name.en": "Informe o nome em inglês.",
        }),
      ),
    );
    await waitFor(() => {
      const englishInput = screen.getByRole("textbox", { name: "Nome" });
      expect(englishInput).toHaveAttribute("name", "name.en");
      expect(englishInput).toHaveFocus();
      expect(englishInput.scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "center",
      });
    });
  });
});
