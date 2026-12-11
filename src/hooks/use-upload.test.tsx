import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CMS_UPLOAD_MAX_SIZES } from "@/lib/cms/constants";

const { fetchWithSessionRefresh, invalidateQueries, postVersions } = vi.hoisted(
  () => ({
    fetchWithSessionRefresh: vi.fn(),
    invalidateQueries: vi.fn(),
    postVersions: vi.fn(),
  }),
);

vi.mock("@/lib/api/session-refresh", () => ({ fetchWithSessionRefresh }));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries }),
}));
vi.mock("@/api/stetsom", () => ({
  getGetApiLibraryQueryKey: () => ["library"],
  postApiLibraryIdVersions: postVersions,
}));

import { useLibraryUpload } from "./use-upload";

const presign = {
  uploadUrl: "https://storage.test/put",
  file_url: "https://cdn.test/manual.pdf",
  key: "library/manual.pdf",
  method: "PUT",
  expiresIn: 60,
  headers: { "Content-Type": "application/pdf" },
  assetType: "OTHER",
  fileName: "manual.pdf",
};

const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => vi.unstubAllGlobals());

describe("useLibraryUpload", () => {
  it("completes the presign, storage and library registration flow", async () => {
    fetchWithSessionRefresh
      .mockResolvedValueOnce(response(presign))
      .mockResolvedValueOnce(
        response({ asset: { id: "asset-1", filename: "manual.pdf" } }),
      );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
    const { result } = renderHook(() => useLibraryUpload());

    act(() =>
      result.current.upload(
        [new File(["pdf"], "manual.pdf", { type: "application/pdf" })],
        "MANUAL",
      ),
    );
    await waitFor(() => expect(result.current.entries[0]?.status).toBe("done"));

    expect(result.current.entries[0]).toMatchObject({
      fileName: "manual.pdf",
      progress: 100,
      asset: { id: "asset-1" },
    });
    expect(fetchWithSessionRefresh).toHaveBeenCalledTimes(2);
    expect(
      JSON.parse(fetchWithSessionRefresh.mock.calls[0]?.[1].body as string),
    ).toMatchObject({
      fileName: "manual.pdf",
      mimeType: "application/pdf",
      scope: "library",
    });
    expect(
      JSON.parse(fetchWithSessionRefresh.mock.calls[1]?.[1].body as string),
    ).toMatchObject({ type: "MANUAL", size_bytes: 3 });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["library"] });

    act(() => result.current.clearDone());
    expect(result.current.entries).toEqual([]);
  });

  it("rejects unsupported MIME types without making network requests", async () => {
    const { result } = renderHook(() => useLibraryUpload());
    act(() =>
      result.current.upload([
        new File(["x"], "program.exe", { type: "application/octet-stream" }),
      ]),
    );

    await waitFor(() =>
      expect(result.current.entries[0]?.status).toBe("error"),
    );
    expect(result.current.entries[0]?.error).toContain("não permitido");
    expect(result.current.errorCount).toBe(1);
    expect(fetchWithSessionRefresh).not.toHaveBeenCalled();
  });

  it("rejects files above their CMS limit and returns no entry for an empty batch", async () => {
    const { result } = renderHook(() => useLibraryUpload());
    const tooLarge = new File(["pdf"], "manual.pdf", {
      type: "application/pdf",
    });
    Object.defineProperty(tooLarge, "size", {
      value: CMS_UPLOAD_MAX_SIZES.PDF + 1,
    });

    let empty: unknown;
    act(() => {
      empty = result.current.uploadItems([]);
      result.current.upload([tooLarge]);
    });
    await waitFor(() =>
      expect(result.current.entries[0]?.status).toBe("error"),
    );

    expect(empty).toEqual([]);
    expect(result.current.entries[0]?.error).toContain("limite de");
    expect(fetchWithSessionRefresh).not.toHaveBeenCalled();
  });

  it("shows a friendly expired-session message when presigning returns 401", async () => {
    fetchWithSessionRefresh.mockResolvedValue(response({}, 401));
    const { result } = renderHook(() => useLibraryUpload());
    act(() =>
      result.current.upload([
        new File(["pdf"], "manual.pdf", { type: "application/pdf" }),
      ]),
    );

    await waitFor(() =>
      expect(result.current.entries[0]?.status).toBe("error"),
    );
    expect(result.current.entries[0]?.error).toBe(
      "Sua sessão expirou. Faça login novamente.",
    );
    expect(result.current.isUploading).toBe(false);
  });

  it("uses a fallback message for unreadable presign errors and reports storage failures", async () => {
    fetchWithSessionRefresh.mockResolvedValueOnce(
      new Response("not json", { status: 502 }),
    );
    const { result } = renderHook(() => useLibraryUpload());
    act(() =>
      result.current.upload([
        new File(["pdf"], "manual.pdf", { type: "application/pdf" }),
      ]),
    );
    await waitFor(() =>
      expect(result.current.entries[0]?.status).toBe("error"),
    );
    expect(result.current.entries[0]?.error).toBe("Presign falhou (502)");

    fetchWithSessionRefresh.mockResolvedValueOnce(response(presign));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 403 })),
    );
    act(() =>
      result.current.upload([
        new File(["pdf"], "manual.pdf", { type: "application/pdf" }),
      ]),
    );
    await waitFor(() =>
      expect(result.current.entries[1]?.status).toBe("error"),
    );
    expect(result.current.entries[1]?.error).toBe(
      "Upload para o storage falhou (HTTP 403)",
    );
  });

  it("uploads a version through the version endpoint and refreshes the library", async () => {
    fetchWithSessionRefresh.mockResolvedValue(response(presign));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
    postVersions.mockResolvedValue({});
    const { result } = renderHook(() => useLibraryUpload());
    let uploaded = false;

    await act(async () => {
      uploaded = await result.current.uploadVersion(
        "asset-1",
        new File(["v2"], "manual.pdf", { type: "application/pdf" }),
      );
    });

    expect(uploaded).toBe(true);
    expect(postVersions).toHaveBeenCalledWith("asset-1", {
      file_url: presign.file_url,
      size_bytes: 2,
    });
    expect(result.current.entries[0]).toMatchObject({
      status: "done",
      progress: 100,
    });
  });

  it("keeps version registration failures actionable", async () => {
    fetchWithSessionRefresh.mockResolvedValue(response(presign));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
    postVersions.mockRejectedValue(new Error("Falha ao registrar versão"));
    const { result } = renderHook(() => useLibraryUpload());
    let uploaded = true;

    await act(async () => {
      uploaded = await result.current.uploadVersion(
        "asset-1",
        new File(["v2"], "manual.pdf", { type: "application/pdf" }),
      );
    });

    expect(uploaded).toBe(false);
    expect(result.current.entries[0]).toMatchObject({
      status: "error",
      error: "Falha ao registrar versão",
    });
  });

  it("resolves image dimensions and releases previews when completed entries are cleared", async () => {
    const createObjectURL = vi
      .fn()
      .mockReturnValueOnce("blob:preview")
      .mockReturnValueOnce("blob:dimensions");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL });
    vi.stubGlobal(
      "Image",
      class MockImage {
        naturalWidth = 640;
        naturalHeight = 480;
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(_value: string) {
          this.onload?.();
        }
      },
    );
    fetchWithSessionRefresh
      .mockResolvedValueOnce(response(presign))
      .mockResolvedValueOnce(response({ asset: { id: "asset-image" } }));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
    const { result } = renderHook(() => useLibraryUpload());

    act(() =>
      result.current.upload([
        new File(["image"], "product.jpg", { type: "image/jpeg" }),
      ]),
    );
    await waitFor(() => expect(result.current.entries[0]?.status).toBe("done"));

    expect(
      JSON.parse(fetchWithSessionRefresh.mock.calls[1]?.[1].body as string),
    ).toMatchObject({ width: 640, height: 480 });
    act(() => result.current.clearFinished());
    expect(result.current.entries).toEqual([]);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:dimensions");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });

  it("clears only successful uploads and keeps failed entries available for retry", async () => {
    fetchWithSessionRefresh
      .mockResolvedValueOnce(response(presign))
      .mockResolvedValueOnce(
        response({ error: { message: "Falha ao salvar" } }, 500),
      );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
    const { result } = renderHook(() => useLibraryUpload());

    act(() =>
      result.current.upload([
        new File(["pdf"], "manual.pdf", { type: "application/pdf" }),
      ]),
    );
    await waitFor(() =>
      expect(result.current.entries[0]?.status).toBe("error"),
    );
    expect(result.current.entries[0]?.error).toBe("Falha ao salvar");

    act(() => result.current.clearDone());
    expect(result.current.entries).toHaveLength(1);
    expect(result.current.errorCount).toBe(1);
  });

  it("continues when image metadata cannot be read and releases its preview", async () => {
    const createObjectURL = vi
      .fn()
      .mockReturnValueOnce("blob:preview")
      .mockReturnValueOnce("blob:dimensions");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL });
    vi.stubGlobal(
      "Image",
      class BrokenImage {
        onerror: (() => void) | null = null;
        set src(_value: string) {
          this.onerror?.();
        }
      },
    );
    fetchWithSessionRefresh
      .mockResolvedValueOnce(response(presign))
      .mockResolvedValueOnce(response({ asset: { id: "asset-image" } }));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
    const { result } = renderHook(() => useLibraryUpload());

    act(() =>
      result.current.upload([
        new File(["image"], "product.jpg", { type: "image/jpeg" }),
      ]),
    );
    await waitFor(() => expect(result.current.entries[0]?.status).toBe("done"));
    expect(
      JSON.parse(fetchWithSessionRefresh.mock.calls[1]?.[1].body as string),
    ).not.toHaveProperty("width");

    act(() => result.current.clearDone());
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:dimensions");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });
});
