import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWizardDraft } from "./use-wizard-draft";
import { draftOf, initWizardState } from "./wizard-store";

const key = "stetsom:cms-draft:product:new";
beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("product wizard draft recovery", () => {
  it("offers a valid older draft and restores it through the reducer", () => {
    const state = initWizardState("create");
    const draft = { ...draftOf(state), name: { pt: "Rascunho recuperado" } };
    localStorage.setItem(
      key,
      JSON.stringify({
        savedAt: "2026-12-01T10:00:00.000Z",
        value: draft,
        base: "older",
      }),
    );
    const dispatch = vi.fn();
    const { result } = renderHook(() =>
      useWizardDraft(state, dispatch, { deleted: false }),
    );
    expect(result.current.draft?.value.name.pt).toBe("Rascunho recuperado");
    expect(result.current.changedSince).toBe(true);
    act(() => result.current.restore());
    expect(dispatch).toHaveBeenCalledWith({ type: "restore_draft", draft });
    expect(result.current.draft).toBeNull();
  });

  it("discards malformed drafts and clears drafts when records are saved or deleted", () => {
    localStorage.setItem(
      key,
      JSON.stringify({ savedAt: "now", value: { name: { pt: "old" } } }),
    );
    const state = initWizardState("create");
    const { result, rerender } = renderHook(
      ({
        current,
        deleted,
      }: {
        current: ReturnType<typeof initWizardState>;
        deleted: boolean;
      }) => useWizardDraft(current, vi.fn(), { deleted }),
      { initialProps: { current: state, deleted: false } },
    );
    expect(result.current.draft).toBeNull();
    act(() => result.current.discard());
    expect(localStorage.getItem(key)).toBeNull();

    localStorage.setItem("stetsom:cms-draft:product:p1", "draft");
    rerender({
      current: { ...state, mode: "edit", productId: "p1" },
      deleted: false,
    });
    expect(localStorage.getItem("stetsom:cms-draft:product:p1")).toBeNull();
    localStorage.setItem("stetsom:cms-draft:product:p1", "draft");
    rerender({
      current: { ...state, mode: "edit", productId: "p1" },
      deleted: true,
    });
    expect(localStorage.getItem("stetsom:cms-draft:product:p1")).toBeNull();
  });
});
