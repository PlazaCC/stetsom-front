import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreviewBridge } from "./use-preview-bridge";

const types = {
  ready: "CMS_READY",
  model: "CMS_MODEL",
  selection: "CMS_SELECTION",
  intent: "CMS_INTENT",
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("usePreviewBridge", () => {
  it("sends current model and selection after a same-origin handshake", () => {
    const onIntent = vi.fn();
    const { result, rerender, unmount } = renderHook(
      ({ model, selection }: { model: { title: string }; selection: string }) =>
        usePreviewBridge(types, model, selection, onIntent, 150),
      { initialProps: { model: { title: "Initial" }, selection: "hero" } },
    );
    const iframe = document.createElement("iframe");
    document.body.append(iframe);
    result.current.current = iframe;
    const postMessage = vi
      .spyOn(iframe.contentWindow!, "postMessage")
      .mockImplementation(() => undefined);

    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://other.example",
          data: { type: types.ready },
        }),
      ),
    );
    expect(postMessage).not.toHaveBeenCalled();

    rerender({ model: { title: "Latest" }, selection: "hero:title" });
    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          data: { type: types.ready },
        }),
      ),
    );
    expect(postMessage).toHaveBeenCalledWith(
      { type: types.model, model: { title: "Latest" } },
      window.location.origin,
    );
    expect(postMessage).toHaveBeenCalledWith(
      { type: types.selection, selection: "hero:title" },
      window.location.origin,
    );

    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          data: { type: types.intent, target: "hero:description" },
        }),
      ),
    );
    expect(onIntent).toHaveBeenCalledWith("hero:description");

    act(() => vi.advanceTimersByTime(150));
    expect(postMessage).toHaveBeenCalledWith(
      { type: types.model, model: { title: "Latest" } },
      window.location.origin,
    );
    unmount();
  });

  it("cancels a pending debounced model update on unmount", () => {
    const { result, unmount } = renderHook(() =>
      usePreviewBridge(types, { title: "Draft" }, null, vi.fn()),
    );
    const iframe = document.createElement("iframe");
    document.body.append(iframe);
    result.current.current = iframe;
    const postMessage = vi
      .spyOn(iframe.contentWindow!, "postMessage")
      .mockImplementation(() => undefined);
    unmount();

    act(() => vi.advanceTimersByTime(200));
    expect(postMessage).not.toHaveBeenCalled();
  });
});
