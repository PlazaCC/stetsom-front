import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useInlineUpload } from "./use-inline-upload";

const slot = {
  uploadUrl: "https://storage.test/upload",
  file_url: "https://cdn.test/image.png",
  key: "uploads/image.png",
  method: "PUT" as const,
  expiresIn: 60,
  headers: { "Content-Type": "image/png" },
  assetType: "IMAGE" as const,
  fileName: "image.png",
};

afterEach(() => vi.unstubAllGlobals());

describe("useInlineUpload", () => {
  it("tracks successful uploads and reports completion", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
    const { result } = renderHook(() => useInlineUpload());
    let succeeded = false;

    await act(async () => {
      succeeded = await result.current.upload(
        { image: slot },
        new Map([
          ["image", new File(["image"], "image.png", { type: "image/png" })],
        ]),
      );
    });

    expect(succeeded).toBe(true);
    expect(result.current.entries).toMatchObject([
      { key: "image", status: "done", progress: 100, fileName: "image.png" },
    ]);
    expect(result.current).toMatchObject({
      hasErrors: false,
      isUploading: false,
      allDone: true,
    });
  });

  it("keeps a failed item visible with an actionable error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    const { result } = renderHook(() => useInlineUpload());

    await act(async () => {
      await expect(
        result.current.upload(
          { image: slot },
          new Map([
            ["image", new File(["image"], "image.png", { type: "image/png" })],
          ]),
        ),
      ).resolves.toBe(false);
    });

    expect(result.current.entries[0]).toMatchObject({
      status: "error",
      error: "Upload falhou (HTTP 503)",
    });
    expect(result.current).toMatchObject({
      hasErrors: true,
      isUploading: false,
      allDone: false,
    });
  });

  it("treats an empty slot set as complete without creating entries", async () => {
    const { result } = renderHook(() => useInlineUpload());
    await act(async () => {
      await expect(result.current.upload({}, new Map())).resolves.toBe(true);
    });
    expect(result.current.entries).toEqual([]);
    expect(result.current.allDone).toBe(false);
  });
});
