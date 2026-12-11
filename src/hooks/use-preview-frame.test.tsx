import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreviewFrame } from "./use-preview-frame";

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
});

describe("usePreviewFrame", () => {
  it("announces readiness, retries until a model arrives, and applies same-origin updates", () => {
    const postMessage = vi
      .spyOn(window, "postMessage")
      .mockImplementation(() => undefined);
    const { result, unmount } = renderHook(() =>
      usePreviewFrame<{ title: string }, string>(types),
    );

    expect(postMessage).toHaveBeenCalledWith(
      { type: types.ready },
      window.location.origin,
    );
    act(() => vi.advanceTimersByTime(500));
    expect(postMessage).toHaveBeenCalledTimes(3);

    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://other.example",
          data: { type: types.model, model: { title: "Ignored" } },
        }),
      ),
    );
    expect(result.current.model).toBeNull();

    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          data: { type: types.model, model: { title: "Preview" } },
        }),
      ),
    );
    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          data: { type: types.selection, selection: "hero" },
        }),
      ),
    );
    expect(result.current).toMatchObject({
      model: { title: "Preview" },
      selection: "hero",
    });

    act(() => result.current.emitIntent("hero:title"));
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: types.intent, target: "hero:title" },
      window.location.origin,
    );

    const callCount = postMessage.mock.calls.length;
    act(() => vi.advanceTimersByTime(250));
    expect(postMessage).toHaveBeenCalledTimes(callCount);
    unmount();
    act(() => vi.advanceTimersByTime(1000));
    expect(postMessage).toHaveBeenCalledTimes(callCount);
  });

  it("clears the readiness retry when the frame unmounts before receiving a model", () => {
    const postMessage = vi
      .spyOn(window, "postMessage")
      .mockImplementation(() => undefined);
    const { unmount } = renderHook(() => usePreviewFrame(types));
    unmount();

    act(() => vi.advanceTimersByTime(1000));
    expect(postMessage).toHaveBeenCalledTimes(1);
  });
});
