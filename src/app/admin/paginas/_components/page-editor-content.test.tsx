import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PageBlock } from "@/api/stetsom/model";
import { OrvalApiError } from "@/api/stetsom/orval-client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PageEditorContent } from "./page-editor-content";

const mocks = vi.hoisted(() => ({
  page: { title: { pt: "Home" }, blocks: [] as PageBlock[] },
  downloadCategories: { items: [] as { category: string; count: number }[] },
  loading: false,
  postBlock: vi.fn(),
  patchBlock: vi.fn(),
  patchConfig: vi.fn(),
  invalidate: vi.fn(),
  setQueryData: vi.fn(),
  push: vi.fn(),
  clearDraft: vi.fn(),
  error: vi.fn(),
  apiError: vi.fn(),
  warrantySave: vi.fn(),
  config: {
    social_feed: {
      profile_image_library_id: "",
      profile_image_url: "",
      handle: "@STETSOMBRASIL",
      title: { pt: "MÍDIAS SOCIAIS" },
      subtitle: { pt: "Participe" },
      ctaLabel: { pt: "Seguir no Instagram" },
      ctaHref: "https://instagram.com/stetsombrasil",
      posts: [],
    },
  },
  sectionDraft: null as { savedAt: string } | null,
  restoreDraft: vi.fn(),
  discardDraft: vi.fn(),
  previewCategories: [] as unknown[],
  previewProducts: [] as unknown[],
  queryResults: [] as unknown[][],
  queryCalls: 0,
  runPreviewQueries: false,
}));

vi.mock("@/api/stetsom", () => ({
  getGetApiPagesSlugCmsQueryKey: (pageId: string) => ["page", pageId],
  getGetApiPagesSlugQueryKey: (slug: string) => ["public-page", slug],
  getGetApiConfigQueryKey: () => ["config"],
  getApiProducts: vi.fn(),
  getApiLibraryId: vi.fn(),
  getApiProductsAdminId: vi.fn(),
  patchApiPagesSlugBlocksBlockId: mocks.patchBlock,
  postApiPagesSlugBlocks: mocks.postBlock,
  useGetApiBanners: () => ({
    data: { items: [] },
    isLoading: false,
    isError: false,
  }),
  useGetApiBannersActive: () => ({ data: { items: [] } }),
  useGetApiContactDepartments: () => ({ data: [] }),
  useGetApiPagesSlugCms: () => ({ data: mocks.page, isLoading: mocks.loading }),
  useGetApiPartnerLocations: () => ({ data: [] }),
  useGetApiPagesSlug: () => ({ data: { blocks: [] } }),
  useGetApiCategoriesAdmin: () => ({ data: mocks.previewCategories }),
  useGetApiProducts: () => ({ data: { items: mocks.previewProducts } }),
  useGetApiConfig: () => ({ data: mocks.config }),
}));
vi.mock("@/api/stetsom/endpoints/config/config", () => ({
  getGetApiConfigQueryKey: () => ["config"],
  patchApiConfig: mocks.patchConfig,
}));
vi.mock("@/api/stetsom/endpoints/faq-public/faq-public", () => ({
  useGetApiFaqs: () => ({ data: [] }),
}));
vi.mock("@/api/stetsom/endpoints/downloads-public/downloads-public", () => ({
  useGetApiDownloadsCategories: () => ({ data: mocks.downloadCategories }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    invalidateQueries: mocks.invalidate,
    setQueryData: mocks.setQueryData,
  }),
  useQueries: ({
    queries,
  }: {
    queries: { queryFn?: (context: { signal: AbortSignal }) => unknown }[];
  }) => {
    const call = mocks.queryCalls++;
    if (mocks.runPreviewQueries) {
      for (const query of queries) {
        query.queryFn?.({ signal: new AbortController().signal });
      }
    }
    return mocks.queryResults[call] ?? queries.map(() => ({}));
  },
  useMutation: (options: {
    mutationFn: (value: unknown) => unknown | Promise<unknown>;
    onSuccess?: (result: unknown, variables: unknown) => unknown;
    onError?: (error: unknown) => unknown;
  }) => ({
    isPending: false,
    mutate: async (variables: unknown) => {
      try {
        const result = await options.mutationFn(variables);
        await options.onSuccess?.(result, variables);
      } catch (error) {
        options.onError?.(error);
      }
    },
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) => <a href={href}>{children}</a>,
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ error: mocks.error, apiError: mocks.apiError }),
}));
vi.mock("@/hooks/use-local-draft", () => ({
  clearLocalDraft: mocks.clearDraft,
}));
vi.mock("./use-section-local-draft", () => ({
  sectionDraftKey: (pageId: string, blockId: string) => `${pageId}:${blockId}`,
  useSectionLocalDraft: () => ({
    draft: mocks.sectionDraft,
    changedSince: true,
    restore: mocks.restoreDraft,
    discard: mocks.discardDraft,
  }),
}));
vi.mock("./build-page-preview-model", () => ({
  buildPagePreviewModel: (
    _pageId: string,
    _blocks: PageBlock[],
    _banners: unknown[],
    _centers: unknown[],
    _departments: unknown[],
    _publicBlocks: unknown,
    _faqs: unknown[],
    _categories: unknown[],
    _products: unknown[],
    _warranty: unknown,
    categoryProducts: unknown,
    coverUrls: unknown,
    selectedProducts: unknown,
  ) => ({
    pageId: "home",
    data: { categoryProducts, coverUrls, selectedProducts },
  }),
}));
vi.mock("@/app/admin/_components/admin-route-meta", () => ({
  SetRouteLabel: () => null,
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    children,
    footer,
  }: {
    children: React.ReactNode;
    footer: React.ReactNode;
  }) => (
    <main>
      {children}
      {footer}
    </main>
  ),
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onBack,
    onPrimary,
    primaryLabel,
    isPrimaryDisabled,
    previewAction,
  }: {
    onBack: () => void;
    onPrimary: () => void;
    primaryLabel: string;
    isPrimaryDisabled: boolean;
    previewAction?: { label: string; onClick: () => void };
  }) => (
    <footer>
      <button type="button" onClick={onBack}>
        Voltar páginas
      </button>
      {previewAction && (
        <button type="button" onClick={previewAction.onClick}>
          {previewAction.label}
        </button>
      )}
      <button type="button" onClick={onPrimary} disabled={isPrimaryDisabled}>
        {primaryLabel}
      </button>
    </footer>
  ),
}));
vi.mock("@/app/admin/_components/product-wizard/product-editor-layout", () => ({
  ProductEditorLayout: ({
    preview,
    panel,
  }: {
    preview: React.ReactNode;
    panel: React.ReactNode;
  }) => (
    <div>
      {preview}
      {panel}
    </div>
  ),
}));
vi.mock("./page-preview-canvas", () => ({
  PagePreviewCanvas: ({
    model,
    onIntent,
    onDeviceChange,
  }: {
    model: {
      data?: {
        selectedProducts?: { name: string }[];
        coverUrls?: Record<string, string>;
      };
    };
    onIntent: (target: string) => void;
    onDeviceChange: (device: string) => void;
  }) => (
    <div>
      <output aria-label="Produtos selecionados no preview">
        {model.data?.selectedProducts
          ?.map((product) => product.name)
          .join(", ")}
      </output>
      <output aria-label="Capas carregadas no preview">
        {Object.values(model.data?.coverUrls ?? {}).join(", ")}
      </output>
      <button type="button" onClick={() => onIntent("history")}>
        Preview history
      </button>
      <button type="button" onClick={() => onDeviceChange("desktop")}>
        Desktop preview
      </button>
    </div>
  ),
}));
vi.mock("./section-form-renderer", () => ({
  SectionFormRenderer: ({
    data,
    onChange,
    showErrors,
    serverErrors,
  }: {
    data: Record<string, unknown>;
    onChange: (value: Record<string, unknown>) => void;
    showErrors: boolean;
    serverErrors?: Record<string, string>;
  }) => (
    <div data-testid="section-editor" data-show-errors={showErrors}>
      <span>
        {String((data.title as { pt?: string } | undefined)?.pt ?? "")}
      </span>
      <button
        type="button"
        onClick={() => onChange({ ...data, title: { pt: "Alterado" } })}
      >
        Alterar rascunho
      </button>
      {Object.values(serverErrors ?? {}).map((message) => (
        <p key={message} role="alert">
          {message}
        </p>
      ))}
    </div>
  ),
}));
vi.mock("./banners-summary-panel", () => ({
  BannersSummaryPanel: () => <div>Resumo de banners</div>,
}));
vi.mock("./warranty-float-panel", () => ({
  WarrantyFloatPanel: ({
    onStateChange,
  }: {
    onStateChange: (state: {
      save: () => void;
      dirty: boolean;
      isPending: boolean;
    }) => void;
  }) => (
    <div>
      <span>Configuração do botão flutuante</span>
      <button
        onClick={() =>
          onStateChange({
            save: mocks.warrantySave,
            dirty: true,
            isPending: false,
          })
        }
      >
        Alterar configuração flutuante
      </button>
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/draft-restore-banner", () => ({
  DraftRestoreBanner: ({
    onRestore,
    onDiscard,
  }: {
    onRestore: () => void;
    onDiscard: () => void;
  }) => (
    <div>
      Rascunho restaurável
      <button type="button" onClick={onRestore}>
        Restaurar rascunho local
      </button>
      <button type="button" onClick={onDiscard}>
        Descartar rascunho local
      </button>
    </div>
  ),
}));

const block: PageBlock = {
  block_id: "history-block",
  section_id: "history",
  type: "IMAGE",
  order: 0,
  data: { title: { pt: "História atual" } },
  available_locales: ["pt"],
};

beforeEach(() => {
  mocks.page = { title: { pt: "Home" }, blocks: [] };
  mocks.downloadCategories = { items: [] };
  mocks.loading = false;
  mocks.sectionDraft = null;
  mocks.previewCategories = [];
  mocks.previewProducts = [];
  mocks.queryResults = [];
  mocks.queryCalls = 0;
  mocks.runPreviewQueries = false;
  for (const mock of [
    mocks.postBlock,
    mocks.patchBlock,
    mocks.invalidate,
    mocks.setQueryData,
    mocks.push,
    mocks.clearDraft,
    mocks.error,
    mocks.apiError,
    mocks.warrantySave,
    mocks.patchConfig,
    mocks.restoreDraft,
    mocks.discardDraft,
  ])
    mock.mockReset();
  mocks.postBlock.mockImplementation(
    async (_pageId: string, payload: { section_id: string }) => ({
      ...block,
      block_id: "created",
      section_id: payload.section_id,
    }),
  );
  mocks.patchBlock.mockImplementation(
    async (
      _pageId: string,
      blockId: string,
      body: { data: PageBlock["data"] },
    ) => ({ ...block, block_id: blockId, data: body.data }),
  );
  mocks.patchConfig.mockImplementation(async (body: unknown) => ({
    ...mocks.config,
    ...(body as object),
  }));
});

describe("PageEditorContent", () => {
  it.each(["home", "about"])(
    "saves %s social edits once through shared config instead of the page block",
    async (pageId) => {
      mocks.page = {
        title: { pt: pageId },
        blocks: [
          {
            ...block,
            block_id: "social-home",
            section_id: "social",
            type: "GALLERY",
            data: {},
          },
        ],
      };
      render(<PageEditorContent pageId={pageId} />);

      fireEvent.click(screen.getByRole("button", { name: "Mídias sociais" }));
      fireEvent.click(screen.getByRole("button", { name: "Alterar rascunho" }));
      fireEvent.click(
        screen.getByRole("button", { name: "Salvar alterações" }),
      );

      await waitFor(() => expect(mocks.patchConfig).toHaveBeenCalledOnce());
      await waitFor(() => expect(mocks.setQueryData).toHaveBeenCalled());
      expect(mocks.patchConfig).toHaveBeenCalledWith({
        social_feed: expect.objectContaining({ title: { pt: "Alterado" } }),
      });
      expect(mocks.patchBlock).not.toHaveBeenCalled();
      expect(mocks.setQueryData).toHaveBeenCalledWith(
        ["config"],
        expect.objectContaining({ social_feed: expect.any(Object) }),
      );
      expect(mocks.invalidate).toHaveBeenCalledTimes(2);
    },
  );

  it("returns API validation errors to the social section field and toast", async () => {
    mocks.page = {
      title: { pt: "Home" },
      blocks: [
        {
          ...block,
          block_id: "social-home",
          section_id: "social",
          type: "GALLERY",
          data: {},
        },
      ],
    };
    mocks.patchConfig.mockRejectedValue(
      new OrvalApiError(422, "VALIDATION_ERROR", "Revise os dados enviados.", {
        "social_feed.posts.0.permalink": "Campo: valor inválido.",
      }),
    );
    render(<PageEditorContent pageId="home" />);

    fireEvent.click(screen.getByRole("button", { name: "Mídias sociais" }));
    fireEvent.click(screen.getByRole("button", { name: "Alterar rascunho" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Campo: valor inválido.",
    );
    expect(mocks.apiError).toHaveBeenCalledWith(
      expect.any(OrvalApiError),
      "Não foi possível salvar as mídias sociais",
    );
  });

  it("directs catalog editors to product management and returns to the page list", () => {
    render(<PageEditorContent pageId="catalog" />);
    expect(
      screen.getByText("Os produtos são editados no Catálogo"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Gerenciar produtos" }),
    ).toHaveAttribute("href", "/painel-web/produtos");
    fireEvent.click(screen.getByRole("button", { name: "Voltar páginas" }));
    expect(mocks.push).toHaveBeenCalledWith("/painel-web/paginas");
  });

  it("preserves an unsaved section draft on same-section preview intent, then saves it", async () => {
    mocks.page = { title: { pt: "Home" }, blocks: [block] };
    mocks.patchBlock.mockResolvedValue({
      ...block,
      data: { title: { pt: "Alterado" } },
    });
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));
    expect(screen.getByTestId("section-editor")).toBeInTheDocument();
    expect(screen.getByTestId("section-editor")).toHaveTextContent(
      "História atual",
    );
    fireEvent.click(screen.getByRole("button", { name: "Alterar rascunho" }));
    fireEvent.click(screen.getByRole("button", { name: "Preview history" }));
    expect(screen.getByTestId("section-editor")).toHaveTextContent("Alterado");
    expect(
      screen.getByRole("button", { name: "Salvar alterações" }),
    ).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() =>
      expect(mocks.patchBlock).toHaveBeenCalledWith("home", "history-block", {
        data: { title: { pt: "Alterado" } },
      }),
    );
    expect(mocks.clearDraft).toHaveBeenCalledWith("home:history-block");
    expect(mocks.invalidate).toHaveBeenCalledWith({
      queryKey: ["page", "home"],
    });
  });

  it("restores or discards a recoverable local section draft", () => {
    mocks.page = { title: { pt: "Home" }, blocks: [block] };
    mocks.sectionDraft = { savedAt: "2026-12-03T12:00:00.000Z" };
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));

    expect(screen.getByText("Rascunho restaurável")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Restaurar rascunho local" }),
    );
    expect(mocks.restoreDraft).toHaveBeenCalledOnce();
    fireEvent.click(
      screen.getByRole("button", { name: "Descartar rascunho local" }),
    );
    expect(mocks.discardDraft).toHaveBeenCalledOnce();
  });

  it("shows available sections and creates the selected section", async () => {
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Nova" }));
    expect(screen.getByText("Seções disponíveis")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));
    await waitFor(() =>
      expect(mocks.postBlock).toHaveBeenCalledWith("home", {
        section_id: "history",
        type: "IMAGE",
        order: 0,
      }),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({
      queryKey: ["page", "home"],
    });
  });

  it("reports a clear error and preserves the editor when adding a section fails", async () => {
    mocks.postBlock.mockRejectedValue(new Error("network unavailable"));
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Nova" }));
    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível adicionar a seção",
      ),
    );
    expect(screen.getByText("Seções disponíveis")).toBeInTheDocument();
  });

  it("keeps the unsaved section open and explains when saving fails", async () => {
    mocks.page = { title: { pt: "Home" }, blocks: [block] };
    mocks.patchBlock.mockRejectedValueOnce(new Error("offline"));
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));
    fireEvent.click(screen.getByRole("button", { name: "Alterar rascunho" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível salvar a seção",
      ),
    );
    expect(screen.getByTestId("section-editor")).toHaveTextContent("Alterado");
    expect(
      screen.getByRole("button", { name: "Salvar alterações" }),
    ).toBeEnabled();
  });

  it("keeps API field errors visible when saving a non-social section fails", async () => {
    mocks.page = { title: { pt: "Home" }, blocks: [block] };
    mocks.patchBlock.mockRejectedValueOnce(
      new OrvalApiError(422, "VALIDATION_ERROR", "Revise os dados.", {
        "data.title": "Informe um título válido.",
      }),
    );
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));
    fireEvent.click(screen.getByRole("button", { name: "Alterar rascunho" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(
      await screen.findByText("data.title: Informe um título válido."),
    ).toHaveAttribute("role", "alert");
    expect(screen.getByTestId("section-editor")).toHaveTextContent("Alterado");
  });

  it("clears section API errors when navigating to another section", async () => {
    mocks.page = { title: { pt: "Home" }, blocks: [block] };
    mocks.patchBlock.mockRejectedValueOnce(
      new OrvalApiError(422, "VALIDATION_ERROR", "Revise os dados.", {
        "data.title": "Informe um título válido.",
      }),
    );
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));
    fireEvent.click(screen.getByRole("button", { name: "Alterar rascunho" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(
      await screen.findByText("data.title: Informe um título válido."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Banners" }));

    expect(
      screen.queryByText("data.title: Informe um título válido."),
    ).not.toBeInTheDocument();
  });

  it("keeps the banners exit action available and saves a dirty floating-button panel", () => {
    render(<PageEditorContent pageId="home" />);
    fireEvent.click(screen.getByRole("button", { name: "Banners" }));
    expect(screen.getByText("Resumo de banners")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Concluído" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Concluído" }));

    fireEvent.click(screen.getByRole("button", { name: "Botão flutuante" }));
    expect(
      screen.getByText("Configuração do botão flutuante"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Salvar alterações" }),
    ).toBeDisabled();
    fireEvent.click(
      screen.getByRole("button", { name: "Alterar configuração flutuante" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    expect(mocks.warrantySave).toHaveBeenCalled();
  });

  it("opens the selected section on the public page without losing the current page context", () => {
    mocks.page = { title: { pt: "Home" }, blocks: [block] };
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<PageEditorContent pageId="home" />);

    fireEvent.click(screen.getByRole("button", { name: "Nossa história" }));
    fireEvent.click(screen.getByRole("button", { name: "Ver no site" }));

    expect(open).toHaveBeenCalledWith("/", "_blank", "noopener");
    open.mockRestore();
  });

  it("shows library links for published support documentation", () => {
    const documentation: PageBlock = {
      ...block,
      block_id: "documentation-block",
      section_id: "documentation",
      data: { title: { pt: "Downloads" } },
    };
    mocks.page = { title: { pt: "Suporte" }, blocks: [documentation] };
    mocks.downloadCategories = {
      items: [{ category: "PRODUCT_MANUAL", count: 12 }],
    };
    render(<PageEditorContent pageId="support" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Downloads e documentação" }),
    );

    expect(screen.getByText("Conteúdo publicado")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "PRODUCT_MANUAL (12)" }),
    ).toHaveAttribute("href", "/painel-web/biblioteca?types=PRODUCT_MANUAL");
    expect(
      screen.getByRole("link", { name: "Abrir biblioteca" }),
    ).toHaveAttribute("href", "/painel-web/biblioteca");
  });

  it("blocks saving featured tabs that have no selected products and explains the correction", () => {
    const featured: PageBlock = {
      ...block,
      block_id: "featured-block",
      section_id: "featured",
      data: {
        tabs: [{ category_id: "audio", mode: "manual", product_ids: [] }],
      },
    };
    mocks.page = { title: { pt: "Home" }, blocks: [featured] };
    render(<PageEditorContent pageId="home" />);

    fireEvent.click(screen.getByRole("button", { name: "Destaques" }));
    fireEvent.click(screen.getByRole("button", { name: "Alterar rascunho" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(mocks.patchBlock).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith(
      "Não foi possível salvar a seção",
      "Há abas sem categoria ou sem produtos. Adicione ao menos 1 produto em cada aba ou remova a aba.",
    );
  });

  it("keeps unknown stored sections visible and explains that no editor is available", () => {
    const legacy: PageBlock = {
      ...block,
      block_id: "legacy-block",
      section_id: "legacy_campaign",
      data: {},
    };
    mocks.page = { title: { pt: "Home" }, blocks: [legacy] };
    render(<PageEditorContent pageId="home" />);

    fireEvent.click(screen.getByRole("button", { name: "legacy_campaign" }));

    expect(
      screen.getByText("Esta seção não possui editor configurado."),
    ).toBeInTheDocument();
  });

  it("builds the home preview from valid covers, category products and published Portuguese products", () => {
    mocks.runPreviewQueries = true;
    mocks.previewCategories = [
      {
        id: "audio",
        name: { pt: "Áudio" },
        slug: { pt: "audio" },
        lines: [],
        order: 1,
        created_at: "2026-01-01",
        updated_at: "2026-01-01",
      },
    ];
    const makeProduct = (id: string, status: string, locales: string[]) => ({
      id,
      sku: id === "published" ? id : null,
      slug: { pt: id },
      name: {
        pt:
          id === "published"
            ? "Produto publicado"
            : id === "without-image"
              ? "Produto sem imagem"
              : "Produto indisponível",
      },
      category_id: "audio",
      available_locales: locales,
      images: [
        { order: 1, image_url: "/secondary.webp", is_highlight: false },
        { order: 0, image_url: "/primary.webp", is_highlight: true },
      ],
      status,
      is_discontinued: false,
      is_export: false,
      highlight_attributes: ["power"],
      variants: [{ name: "Preto" }],
    });
    const featured: PageBlock = {
      ...block,
      block_id: "featured-preview",
      section_id: "featured",
      data: {
        tabs: [
          {
            category_id: "audio",
            mode: "manual",
            product_ids: [
              "published",
              "unpublished",
              "missing-product",
              "missing-category",
              "discontinued",
              "english-only",
              "without-image",
            ],
            covers: [
              { product_id: "published", cover_library_id: "cover-1" },
              { product_id: "published", cover_library_id: "cover-2" },
              { product_id: "published", cover_library_id: "cover-3" },
            ],
          },
        ],
      },
    };
    mocks.page = { title: { pt: "Home" }, blocks: [featured] };
    mocks.queryResults = [
      [
        {
          data: {
            type: "FEATURED_PRODUCT_COVER",
            current_version_id: "current",
            versions: [
              { version_id: "current", file_url: "/featured-cover.webp" },
            ],
          },
        },
        { data: { type: "IMAGE", current_version_id: "image", versions: [] } },
        {
          data: {
            type: "FEATURED_PRODUCT_COVER",
            current_version_id: "missing",
            versions: [{ version_id: "older", file_url: "/old-cover.webp" }],
          },
        },
      ],
      [{ data: { items: [{ id: "category-product" }] } }],
      [
        {
          data: {
            product: makeProduct("published", "PUBLISHED", ["pt"]),
            category: { name: { pt: "Áudio" } },
          },
        },
        {
          data: {
            product: makeProduct("unpublished", "DRAFT", ["pt"]),
            category: { name: { pt: "Áudio" } },
          },
        },
        { data: { category: { name: { pt: "Áudio" } } } },
        {
          data: {
            product: makeProduct("missing-category", "PUBLISHED", ["pt"]),
          },
        },
        {
          data: {
            product: {
              ...makeProduct("discontinued", "PUBLISHED", ["pt"]),
              is_discontinued: true,
            },
            category: { name: { pt: "Áudio" } },
          },
        },
        {
          data: {
            product: makeProduct("english-only", "PUBLISHED", ["en"]),
            category: { name: { pt: "Áudio" } },
          },
        },
        {
          data: {
            product: {
              ...makeProduct("without-image", "PUBLISHED", []),
              images: [],
              highlight_attributes: [],
            },
            category: { name: { pt: "Áudio" } },
          },
        },
      ],
    ];
    render(<PageEditorContent pageId="home" />);

    expect(
      screen.getByLabelText("Produtos selecionados no preview"),
    ).toHaveTextContent("Produto publicado");
    expect(
      screen.getByLabelText("Produtos selecionados no preview"),
    ).toHaveTextContent("Produto sem imagem");
    expect(
      screen.getByLabelText("Produtos selecionados no preview"),
    ).not.toHaveTextContent("indisponível");
    expect(
      screen.getByLabelText("Capas carregadas no preview"),
    ).toHaveTextContent("/featured-cover.webp");
  });
});
