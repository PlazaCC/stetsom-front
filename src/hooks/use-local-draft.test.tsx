import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearLocalDraft,
  draftSignature,
  useAutosaveDraft,
  useOpeningDraft,
  writeLocalDraft,
} from "./use-local-draft";

const key = "product-1";
const storageKey = `stetsom:cms-draft:${key}`;

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("CMS local drafts", () => {
  it("writes, restores, resolves and clears a saved draft", () => {
    writeLocalDraft(key, {
      savedAt: "2026-10-01T10:00:00.000Z",
      value: { name: { pt: "Rascunho" } },
      base: "server-version",
    });
    const { result } = renderHook(() =>
      useOpeningDraft<{ name: { pt: string } }>(key),
    );

    expect(result.current.draft).toMatchObject({
      value: { name: { pt: "Rascunho" } },
      base: "server-version",
    });
    act(() => result.current.resolve());
    expect(result.current.draft).toBeNull();

    clearLocalDraft(key);
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it("ignores malformed or incomplete stored values", () => {
    localStorage.setItem(storageKey, "not json");
    const malformed = renderHook(() => useOpeningDraft(key));
    expect(malformed.result.current.draft).toBeNull();
    malformed.unmount();

    localStorage.setItem(
      storageKey,
      JSON.stringify({ value: "missing timestamp" }),
    );
    const incomplete = renderHook(() => useOpeningDraft(key));
    expect(incomplete.result.current.draft).toBeNull();
  });

  it("autosaves only after the configured quiet period and cancels stale writes", () => {
    vi.useFakeTimers();
    const { rerender } = renderHook(
      ({ value, enabled }: { value: string; enabled: boolean }) =>
        useAutosaveDraft(key, value, { enabled, base: "base-1", delayMs: 500 }),
      { initialProps: { value: "first", enabled: true } },
    );

    act(() => vi.advanceTimersByTime(499));
    expect(localStorage.getItem(storageKey)).toBeNull();
    rerender({ value: "latest", enabled: true });
    act(() => vi.advanceTimersByTime(500));
    expect(JSON.parse(localStorage.getItem(storageKey) ?? "{}")).toMatchObject({
      value: "latest",
      base: "base-1",
    });

    clearLocalDraft(key);
    rerender({ value: "disabled", enabled: false });
    act(() => vi.runOnlyPendingTimers());
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it("uses a stable compact signature and tolerates unavailable storage", () => {
    expect(draftSignature({ name: "CMS", order: 1 })).toBe(
      draftSignature({ name: "CMS", order: 1 }),
    );
    expect(draftSignature({ name: "CMS" })).not.toBe(
      draftSignature({ name: "Other" }),
    );

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    expect(() =>
      writeLocalDraft(key, { savedAt: "now", value: "draft" }),
    ).not.toThrow();
  });
});
