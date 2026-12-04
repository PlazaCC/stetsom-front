import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrvalApiError } from "@/api/stetsom/orval-client";
import { useApiFormErrors } from "./api-form-errors";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
      '[name="name.pt"], [name="name"], [data-field-path="name.pt"]',
    );
    expect(focus).toHaveBeenCalledOnce();
    expect(scroll).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
  });
});
