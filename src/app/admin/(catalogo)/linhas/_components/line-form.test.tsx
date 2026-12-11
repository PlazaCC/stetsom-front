import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  post: vi.fn(),
  patch: vi.fn(),
  remove: vi.fn(),
  reorder: vi.fn(),
  categories: [{ id: "cat-1", name: { pt: "Som" }, lines: [] as unknown[] }],
  isLoading: false,
  isError: false,
  errorStatus: 500,
  productImages: [] as {
    image_id: string;
    image_url?: string | null;
    order: number;
  }[],
}));
const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  apiError: vi.fn(),
  deleted: vi.fn(),
}));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const formErrors = vi.hoisted(() => ({
  errors: {},
  capture: vi.fn(),
  clear: vi.fn(),
  get: vi.fn(() => undefined),
}));

vi.mock("@/api/stetsom", () => ({
  deleteApiCategoriesIdLinesLineId: api.remove,
  getGetApiCategoriesAdminQueryKey: () => ["categories"],
  patchApiCategoriesIdLinesLineId: api.patch,
  postApiCategoriesIdLines: api.post,
  putApiCategoriesIdLinesOrder: api.reorder,
  useGetApiCategoriesAdmin: () => ({
    data: api.categories,
    isLoading: api.isLoading,
    isError: api.isError,
    error: new Error("Falha"),
  }),
  useGetApiProductsAdminId: () => ({
    data: { product: { images: api.productImages } },
    isLoading: false,
  }),
}));
vi.mock("@/api/stetsom/orval-client", () => ({
  toApiError: () => ({ status: api.errorStatus }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({ useAdminToast: () => toast }));
vi.mock("@/lib/forms/api-form-errors", () => ({
  useApiFormErrors: () => formErrors,
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/link", () => ({
  default: ({
    children,
    ...props
  }: React.PropsWithChildren<Record<string, unknown>>) => (
    <a {...props}>{children}</a>
  ),
}));
vi.mock("@/app/admin/_components/admin-route-meta", () => ({
  SetRouteLabel: () => null,
}));
vi.mock("@/app/admin/_components/crud/admin-product-picker", () => ({
  AdminProductPicker: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (value: string) => void;
  }) => (
    <button type="button" onClick={() => onChange("product-1")}>
      {value || "Selecionar produto"}
    </button>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-form-section", () => ({
  AdminFormSection: ({ children }: React.PropsWithChildren) => (
    <section>{children}</section>
  ),
  AdminFormSectionContent: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    children,
    footer,
  }: React.PropsWithChildren<{ footer: React.ReactNode }>) => (
    <main>
      {children}
      {footer}
    </main>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-reorder-field", () => ({
  AdminReorderField: ({
    items,
    onChange,
  }: {
    items: Array<{ line_id: string }>;
    onChange: (items: Array<{ line_id: string }>) => void;
  }) => (
    <button type="button" onClick={() => onChange([...items].reverse())}>
      Alterar posição
    </button>
  ),
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onPrimary,
    onBack,
    primaryLabel,
    isPrimaryDisabled,
    deleteAction,
  }: {
    onPrimary: () => void;
    onBack: () => void;
    primaryLabel: string;
    isPrimaryDisabled: boolean;
    deleteAction?: { label: string; onConfirm: () => void };
  }) => (
    <footer>
      <button onClick={onBack}>Voltar</button>
      <button onClick={onPrimary} disabled={isPrimaryDisabled}>
        {primaryLabel}
      </button>
      {deleteAction && (
        <button onClick={deleteAction.onConfirm}>{deleteAction.label}</button>
      )}
    </footer>
  ),
}));
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { pt: string };
    onChange: (value: { pt: string }) => void;
  }) => (
    <label>
      {label}
      <input
        value={value.pt}
        onChange={(event) => onChange({ ...value, pt: event.target.value })}
      />
    </label>
  ),
}));
vi.mock("@/app/admin/_components/crud/related-products-table", () => ({
  RelatedProductsTable: ({
    onProductUnlinked,
  }: {
    onProductUnlinked: (productId: string) => void;
  }) => (
    <button type="button" onClick={() => onProductUnlinked("product-1")}>
      Desvincular produto de referência
    </button>
  ),
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    disabled,
    children,
  }: React.PropsWithChildren<{
    value: string;
    onValueChange: (value: string) => void;
    disabled?: boolean;
  }>) => (
    <select
      aria-label="Categoria"
      value={value}
      disabled={disabled}
      onChange={(event) => onValueChange(event.target.value)}
    >
      {children}
    </select>
  ),
  SelectContent: ({ children }: React.PropsWithChildren) => <>{children}</>,
  SelectItem: ({
    value,
    children,
  }: React.PropsWithChildren<{ value: string }>) => (
    <option value={value}>{children}</option>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

import { LineForm } from "./line-form";

function renderForm(
  lineId?: string,
  initialCategoryId?: string,
  strictMode = false,
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const form = (
    <QueryClientProvider client={client}>
      <LineForm lineId={lineId} initialCategoryId={initialCategoryId} />
    </QueryClientProvider>
  );
  return render(strictMode ? <StrictMode>{form}</StrictMode> : form);
}

describe("LineForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.categories = [{ id: "cat-1", name: { pt: "Som" }, lines: [] }];
    api.isLoading = false;
    api.isError = false;
    api.errorStatus = 500;
    api.productImages = [];
    api.reorder.mockResolvedValue({});
  });

  it("requires a name and category, then creates a line with a generated Portuguese slug", async () => {
    api.post.mockResolvedValue({ lines: [{ line_id: "line-1" }] });
    renderForm();
    const submit = screen.getByRole("button", { name: "Criar linha" });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Som Automotivo" },
    });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole("combobox", { name: "Categoria" }), {
      target: { value: "cat-1" },
    });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("cat-1", {
        name: { pt: "Som Automotivo" },
        slug: { pt: "som-automotivo" },
        order: 0,
      }),
    );
    expect(toast.success).toHaveBeenCalledWith("Linha criada");
    expect(router.replace).toHaveBeenCalledWith(
      "/painel-web/linhas/line-1?category=cat-1",
    );
  });

  it("hydrates an existing line and saves changes in its source category", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Som antigo", en: "Old audio" },
            slug: { pt: "som-antigo" },
            order: 3,
          },
        ],
      },
    ];
    api.patch.mockResolvedValue({});
    renderForm("line-1", undefined, true);

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
        "Som antigo",
      ),
    );
    expect(screen.getByRole("textbox", { name: "Path público" })).toHaveValue(
      "som-antigo",
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Som novo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("cat-1", "line-1", {
        name: { pt: "Som novo", en: "Old audio" },
        slug: { pt: "som-antigo" },
        cover_source: null,
      }),
    );
    expect(toast.success).toHaveBeenCalledWith("Linha salva");
  });

  it("stages a friendly position change and saves it with the line update", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Linha atual" },
            slug: { pt: "linha-atual" },
            order: 0,
          },
          {
            line_id: "line-2",
            name: { pt: "Outra linha" },
            slug: { pt: "outra-linha" },
            order: 1,
          },
        ],
      },
    ];
    api.patch.mockResolvedValue({});
    renderForm("line-1");

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
        "Linha atual",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Alterar posição" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("cat-1", "line-1", {
        name: { pt: "Linha atual" },
        slug: { pt: "linha-atual" },
        order: 1,
        cover_source: null,
      }),
    );
    expect(api.reorder).not.toHaveBeenCalled();
  });

  it("explains that a new line is added at the end of its category", () => {
    renderForm(undefined, "cat-1");

    expect(screen.getByText("Posição na categoria")).toBeInTheDocument();
    expect(
      screen.getByText(/A linha será adicionada ao final/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("saves the chosen product image as the line card cover", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Som" },
            slug: { pt: "som" },
            order: 0,
          },
        ],
      },
    ];
    api.productImages = [
      { image_id: "image-2", image_url: "/secondary.webp", order: 2 },
      { image_id: "image-1", image_url: null, order: 0 },
    ];
    api.patch.mockResolvedValue({});
    renderForm("line-1");
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Som"),
    );

    fireEvent.click(screen.getByRole("button", { name: "Selecionar produto" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Usar imagem 2" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith(
        "cat-1",
        "line-1",
        expect.objectContaining({
          cover_source: { product_id: "product-1", image_id: "image-2" },
        }),
      ),
    );
  });

  it("explains how to choose a product image and handles products without images", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Som" },
            slug: { pt: "som" },
            order: 0,
          },
        ],
      },
    ];
    renderForm("line-1");

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Som"),
    );
    expect(
      screen.getByText(
        "Selecione um Produto de referência para escolher a imagem.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Selecionar produto" }));

    expect(
      await screen.findByText("Este Produto não possui imagens disponíveis."),
    ).toBeInTheDocument();
  });

  it("clears the cover selection when its product is unlinked from the line", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Som" },
            slug: { pt: "som" },
            order: 0,
            cover_source: { product_id: "product-1", image_id: "image-1" },
          },
        ],
      },
    ];
    api.patch.mockResolvedValue({});
    renderForm("line-1");

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Som"),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Desvincular produto de referência" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith(
        "cat-1",
        "line-1",
        expect.objectContaining({ cover_source: null }),
      ),
    );
  });

  it("deletes the line from its source category and returns to the line list", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Som" },
            slug: { pt: "som" },
            order: 0,
          },
        ],
      },
    ];
    api.remove.mockResolvedValue({});
    renderForm("line-1");

    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Som"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir linha" }));

    await waitFor(() =>
      expect(api.remove).toHaveBeenCalledWith("cat-1", "line-1"),
    );
    expect(toast.deleted).toHaveBeenCalledWith("Som");
    expect(router.replace).toHaveBeenCalledWith("/painel-web/linhas");
  });

  it("shows loading, missing-line, and query-error states", () => {
    api.isLoading = true;
    const loading = renderForm("line-1");
    expect(
      screen.getByRole("status", { name: "Carregando formulário" }),
    ).toBeInTheDocument();
    loading.unmount();

    api.isLoading = false;
    const missing = renderForm("missing");
    expect(screen.getByText("Linha não encontrada.")).toBeInTheDocument();
    missing.unmount();

    api.isError = true;
    renderForm();
    expect(
      screen.getByText(/Não foi possível carregar a linha/),
    ).toBeInTheDocument();
  });

  it("offers a sign-in recovery when loading fails with an authorization error", () => {
    api.isError = true;
    api.errorStatus = 401;
    renderForm();

    expect(
      screen.getByText("Sua sessão expirou ou não há permissão."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Fazer login novamente" }),
    ).toHaveAttribute("href", "/painel-web/login");
  });

  it("uses the not-found state for a missing line response", () => {
    api.isError = true;
    api.errorStatus = 404;
    renderForm();

    expect(screen.getByText("Linha não encontrada.")).toBeInTheDocument();
  });

  it("uses the supplied category and append position when creating from a category page", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Linha 1" },
            slug: { pt: "linha-1" },
            order: 0,
          },
          {
            line_id: "line-2",
            name: { pt: "Linha 2" },
            slug: { pt: "linha-2" },
            order: 1,
          },
        ],
      },
    ];
    api.post.mockResolvedValue({ lines: [] });
    renderForm(undefined, "cat-1");
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Nova linha" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar linha" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("cat-1", {
        name: { pt: "Nova linha" },
        slug: { pt: "nova-linha" },
        order: 2,
      }),
    );
    expect(router.replace).toHaveBeenCalledWith("/painel-web/linhas");
  });

  it("keeps the edited translation in place and reports a save failure", async () => {
    api.categories = [
      {
        id: "cat-1",
        name: { pt: "Som" },
        lines: [
          {
            line_id: "line-1",
            name: { pt: "Som antigo" },
            slug: { pt: "som-antigo" },
            order: 3,
          },
        ],
      },
    ];
    api.patch.mockRejectedValueOnce(new Error("offline"));
    renderForm("line-1");
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
        "Som antigo",
      ),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Som novo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() =>
      expect(formErrors.capture).toHaveBeenCalledWith(expect.any(Error)),
    );
    expect(toast.apiError).toHaveBeenCalledWith(
      expect.any(Error),
      "Não foi possível salvar a linha",
    );
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Som novo",
    );
  });
});
