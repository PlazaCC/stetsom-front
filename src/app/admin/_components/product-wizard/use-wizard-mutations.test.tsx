import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  patch: vi.fn(),
  remove: vi.fn(),
  push: vi.fn(),
  open: vi.fn(),
  toast: {
    draft: vi.fn(),
    success: vi.fn(),
    deleted: vi.fn(),
    apiError: vi.fn(),
    error: vi.fn(),
  },
  capture: vi.fn(),
  categoryQuery: vi.fn(),
  templateQuery: vi.fn(),
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
  postApiProducts: mocks.post,
  patchApiProductsId: mocks.patch,
  deleteApiProductsId: mocks.remove,
  useGetApiCategoriesAdmin: () => ({
    data: [
      {
        id: "c1",
        name: { pt: "Categoria" },
        lines: [{ line_id: "l1", name: { pt: "Linha" } }],
      },
    ],
  }),
  useGetApiTemplates: mocks.templateQuery,
  useGetApiAttributes: () => ({ data: [{ id: "a1" }] }),
  useGetApiAttributeGroups: () => ({ data: [{ id: "g1" }] }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => mocks.toast,
}));
vi.mock("@/lib/forms/api-form-errors", () => ({
  useApiFormErrors: () => ({ capture: mocks.capture }),
}));
vi.mock("@tanstack/react-query", () => ({
  useMutation: (config: { mutationFn: (input: never) => unknown }) => ({
    isPending: false,
    mutateAsync: config.mutationFn,
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));

import { useWizardMutations } from "./use-wizard-mutations";
import { initWizardState } from "./wizard-store";

const saved = (status: "DRAFT" | "PUBLISHED" = "DRAFT") => ({
  id: "p1",
  slug: "speaker",
  status,
  page_blocks: [],
  images: [],
  files: [],
});

describe("product wizard mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.templateQuery.mockReturnValue({ data: [{ id: "t1" }] });
    mocks.post.mockResolvedValue(saved());
    mocks.patch.mockResolvedValue(saved("PUBLISHED"));
    mocks.remove.mockResolvedValue(undefined);
    vi.stubGlobal("open", mocks.open);
  });

  it("loads taxonomy and template options and saves a new draft", async () => {
    const state = {
      ...initWizardState("create"),
      name: { pt: "Produto" },
      category_id: "c1",
    };
    const dispatch = vi.fn();
    const { result } = renderHook(() =>
      useWizardMutations("create", state, dispatch),
    );
    expect(result.current.categories).toEqual([
      { id: "c1", name: "Categoria" },
    ]);
    expect(result.current.lines).toEqual([
      { id: "l1", name: "Linha", category_id: "c1" },
    ]);
    expect(result.current.templates).toEqual([{ id: "t1" }]);
    expect(result.current.attributes).toEqual([{ id: "a1" }]);
    expect(result.current.attributeGroups).toEqual([{ id: "g1" }]);
    await act(() => result.current.handleSaveDraft());
    expect(mocks.post).toHaveBeenCalledOnce();
    expect(mocks.toast.draft).toHaveBeenCalledWith("Produto");
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "mark_saved",
        productId: "p1",
        status: "DRAFT",
      }),
    );
  });

  it("updates and publishes an existing product and exposes its result", async () => {
    const state = {
      ...initWizardState("edit"),
      productId: "p1",
      name: { pt: "Produto" },
      isDirty: true,
    };
    const { result } = renderHook(() =>
      useWizardMutations("edit", state, vi.fn()),
    );
    await act(() => result.current.handlePublish());
    expect(mocks.patch).toHaveBeenCalledWith(
      "p1",
      expect.objectContaining({ status: "PUBLISHED" }),
    );
    expect(mocks.toast.success).toHaveBeenCalledWith(
      "Produto atualizado com sucesso!",
      "As alterações já estão visíveis no catálogo.",
    );
    expect(result.current.publishedResult).toEqual({
      id: "p1",
      slug: "speaker",
      status: "PUBLISHED",
    });
  });

  it("preserves local media metadata when the save response omits asset URLs", async () => {
    mocks.patch.mockResolvedValueOnce({
      ...saved("DRAFT"),
      images: [
        {
          image_id: "image-1",
          library_id: "library-image",
          image_url: null,
          order: 0,
          is_highlight: true,
        },
      ],
      files: [
        {
          file_id: "file-1",
          library_id: "library-file",
          file_url: null,
          filename: null,
          type: null,
          locale: null,
          is_active: true,
        },
      ],
    });
    const state = {
      ...initWizardState("edit"),
      productId: "p1",
      images: [
        {
          id: "image-1",
          library_id: "library-image",
          preview_url: "/local-cover.webp",
          order: 0,
          is_highlight: true,
        },
      ],
      files: [
        {
          id: "file-1",
          library_id: "library-file",
          file_url: "/local-manual.pdf",
          filename: "manual.pdf",
          type: "MANUAL" as const,
          locale: "pt" as const,
          is_active: true,
        },
      ],
    };
    const dispatch = vi.fn();
    const { result } = renderHook(() =>
      useWizardMutations("edit", state, dispatch),
    );

    await act(() => result.current.handleSaveDraft());

    expect(mocks.patch).toHaveBeenCalledOnce();
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "mark_saved",
        images: [
          expect.objectContaining({
            preview_url: "/local-cover.webp",
            is_highlight: true,
          }),
        ],
        files: [
          expect.objectContaining({
            file_url: "/local-manual.pdf",
            filename: "manual.pdf",
            type: "MANUAL",
            locale: null,
          }),
        ],
      }),
    );
  });

  it("reports save errors and keeps create-time preview guidance actionable", async () => {
    mocks.post.mockRejectedValueOnce(new Error("save failed"));
    const { result } = renderHook(() =>
      useWizardMutations("create", initWizardState("create"), vi.fn()),
    );
    await act(() => result.current.handlePublish());
    expect(mocks.capture).toHaveBeenCalledOnce();
    expect(mocks.toast.apiError).toHaveBeenCalledWith(
      expect.any(Error),
      "Erro ao publicar produto",
    );
    act(() => result.current.handlePreview());
    expect(mocks.toast.error).toHaveBeenCalledOnce();
  });

  it("deletes saved products and opens an encoded preview URL", async () => {
    const state = {
      ...initWizardState("edit"),
      productId: "p1",
      name: { pt: "Produto" },
      slug: "speaker & amp",
    };
    const { result } = renderHook(() =>
      useWizardMutations("edit", state, vi.fn()),
    );
    await act(() => result.current.handleDelete());
    expect(mocks.remove).toHaveBeenCalledWith("p1");
    expect(mocks.push).toHaveBeenCalledWith("/painel-web/produtos");
    act(() => result.current.handlePreview());
    expect(mocks.open).toHaveBeenCalledWith(
      "/api/draft?slug=speaker%20%26%20amp",
      "_blank",
      "noopener",
    );
  });
});
