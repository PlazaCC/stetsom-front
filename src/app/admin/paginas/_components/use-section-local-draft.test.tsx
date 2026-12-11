import { act, renderHook } from "@testing-library/react";
import type { PageBlock } from "@/api/stetsom/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { draftSignature, writeLocalDraft } from "@/hooks/use-local-draft";
import {
  sectionDraftKey,
  useSectionLocalDraft,
} from "./use-section-local-draft";

const block = {
  block_id: "history-block",
  section_id: "history",
  type: "TEXT",
  order: 0,
  available_locales: ["pt"],
  data: { title: { pt: "Publicado" } },
} as PageBlock;

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useSectionLocalDraft", () => {
  it("offers a changed local draft and restores it into the editor", () => {
    const key = sectionDraftKey("home", block.block_id);
    const value = { title: { pt: "Alteração local" } };
    writeLocalDraft(key, {
      savedAt: "2026-12-01T10:00:00.000Z",
      value,
      base: draftSignature(block.data),
    });
    const setDraft = vi.fn();
    const { result } = renderHook(() =>
      useSectionLocalDraft("home", block, null, setDraft),
    );

    expect(result.current.draft?.value).toEqual(value);
    expect(result.current.changedSince).toBe(false);
    act(() => result.current.restore());
    expect(setDraft).toHaveBeenCalledWith(value);
    expect(result.current.draft).toBeNull();
  });

  it("marks drafts based on older content and discards them", () => {
    const key = sectionDraftKey("home", block.block_id);
    writeLocalDraft(key, {
      savedAt: "2026-12-01T10:00:00.000Z",
      value: { title: { pt: "Rascunho" } },
      base: "older-version",
    });
    const { result } = renderHook(() =>
      useSectionLocalDraft("home", block, null, vi.fn()),
    );

    expect(result.current.changedSince).toBe(true);
    act(() => result.current.discard());
    expect(localStorage.getItem(`stetsom:cms-draft:${key}`)).toBeNull();
    expect(result.current.draft).toBeNull();
  });

  it("ignores drafts matching the saved data and sections that are not selected", () => {
    const key = sectionDraftKey("home", block.block_id);
    writeLocalDraft(key, {
      savedAt: "2026-12-01T10:00:00.000Z",
      value: block.data,
      base: draftSignature(block.data),
    });
    const { result, rerender } = renderHook(
      ({ selected }: { selected: PageBlock | undefined }) =>
        useSectionLocalDraft("home", selected, null, vi.fn()),
      { initialProps: { selected: block as PageBlock | undefined } },
    );

    expect(result.current.draft).toBeNull();
    rerender({ selected: undefined });
    expect(result.current.draft).toBeNull();
    expect(result.current.changedSince).toBe(false);
  });
});
