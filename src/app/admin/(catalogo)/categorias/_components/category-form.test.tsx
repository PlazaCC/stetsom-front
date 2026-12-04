import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  category: null as Record<string, unknown> | null,
  loading: false,
  error: false,
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  invalidate: vi.fn(),
  success: vi.fn(),
  deleted: vi.fn(),
  apiError: vi.fn(),
  capture: vi.fn(),
  clear: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  deleteApiCategoriesId: mocks.remove,
  getGetApiCategoriesAdminQueryKey: () => ["categories"],
  getGetApiCategoriesIdQueryKey: (id: string) => ["category", id],
  patchApiCategoriesId: mocks.update,
  postApiCategories: mocks.create,
  useGetApiCategoriesAdmin: () => ({ data: [] }),
  useGetApiCategoriesId: () => ({
    data: mocks.category,
    isLoading: mocks.loading,
    isError: mocks.error,
    error: new Error("failed"),
  }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: () => unknown | Promise<unknown>;
    onSuccess?: (data: { id: string }) => unknown;
    onError?: (error: unknown) => unknown;
  }) => ({
    isPending: false,
    mutate: async () => {
      try {
        await options.onSuccess?.(
          (await options.mutationFn()) as { id: string },
        );
      } catch (error) {
        options.onError?.(error);
      }
    },
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));
vi.mock("@/api/stetsom/orval-client", () => ({
  toApiError: () => ({ status: 503 }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({
    success: mocks.success,
    deleted: mocks.deleted,
    apiError: mocks.apiError,
  }),
}));
vi.mock("@/lib/forms/api-form-errors", () => ({
  useApiFormErrors: () => ({
    get: () => undefined,
    clear: mocks.clear,
    capture: mocks.capture,
  }),
}));
vi.mock("@/app/admin/_components/admin-route-meta", () => ({
  SetRouteLabel: () => null,
}));
vi.mock("@/app/admin/_components/crud/admin-form-section", () => ({
  AdminFormSection: ({
    children,
    title,
  }: React.PropsWithChildren<{ title: string }>) => (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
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
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onPrimary,
    primaryLabel,
    isPrimaryDisabled,
    onBack,
    deleteAction,
  }: {
    onPrimary: () => void;
    primaryLabel: string;
    isPrimaryDisabled: boolean;
    onBack: () => void;
    deleteAction?: { label: string; onConfirm: () => void };
  }) => (
    <footer>
      <button disabled={isPrimaryDisabled} onClick={onPrimary}>
        {primaryLabel}
      </button>
      <button onClick={onBack}>Voltar</button>
      {deleteAction && (
        <button onClick={deleteAction.onConfirm}>{deleteAction.label}</button>
      )}
    </footer>
  ),
}));
vi.mock("@/app/admin/_components/crud/i18n-locale-group", () => ({
  I18nLocaleGroup: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { pt: string; en?: string };
    onChange: (value: { pt: string; en?: string }) => void;
  }) => (
    <label>
      {label}
      <input
        aria-label={label}
        value={value.pt ?? ""}
        onChange={(event) => onChange({ ...value, pt: event.target.value })}
      />
    </label>
  ),
}));
vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryAssetPicker: ({
    label,
    onChange,
  }: {
    label: string;
    onChange: (asset: { library_id: string; file_url: string } | null) => void;
  }) => (
    <div>
      {label}
      <button
        onClick={() =>
          onChange({ library_id: "asset-1", file_url: "/icon.svg" })
        }
      >
        Selecionar {label}
      </button>
      <button onClick={() => onChange(null)}>Limpar {label}</button>
    </div>
  ),
}));
vi.mock("./category-templates-section", () => ({
  CategoryTemplatesSection: () => <div>Templates vinculados</div>,
}));
vi.mock("./lines-manager", () => ({
  LinesManager: ({
    lines,
    onChange,
  }: {
    lines: unknown[];
    onChange: (lines: unknown[]) => void;
  }) => (
    <div>
      <span>Linhas: {lines.length}</span>
      <button
        onClick={() =>
          onChange([
            {
              line_id: "linha-1",
              name: { pt: "Linha 1" },
              slug: { pt: "linha-1" },
              order: 0,
            },
          ])
        }
      >
        Adicionar linha
      </button>
    </div>
  ),
}));

import { CategoryForm } from "./category-form";

describe("CategoryForm", () => {
  beforeEach(() => {
    mocks.category = null;
    mocks.loading = false;
    mocks.error = false;
    for (const fn of [
      mocks.create,
      mocks.update,
      mocks.remove,
      mocks.invalidate,
      mocks.success,
      mocks.deleted,
      mocks.apiError,
      mocks.capture,
      mocks.clear,
      mocks.push,
      mocks.replace,
    ])
      fn.mockReset();
    mocks.create.mockResolvedValue({ id: "category-1" });
    mocks.update.mockResolvedValue({ id: "category-1" });
    mocks.remove.mockResolvedValue(undefined);
    mocks.invalidate.mockResolvedValue(undefined);
  });

  it("creates a category with an automatic localized slug and selected media", async () => {
    render(<CategoryForm />);
    expect(
      screen.getByRole("button", { name: "Criar categoria" }),
    ).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Áudio Premium" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar Ícone da categoria" }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Selecionar Capa de Todos os produtos",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Criar categoria" }));

    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: { pt: "Áudio Premium" },
          slug: { pt: "audio-premium" },
          icon_library_id: "asset-1",
          all_products_cover_library_id: "asset-1",
          order: 0,
        }),
      ),
    );
    expect(mocks.success).toHaveBeenCalledWith("Categoria criada");
    expect(mocks.replace).toHaveBeenCalledWith("/admin/categorias/category-1");
  });

  it("hydrates an existing category, saves explicit translations and deletes it", async () => {
    mocks.category = {
      id: "category-1",
      name: { pt: "Amplificadores", en: "Amplifiers" },
      slug: { pt: "amplificadores", en: "amplifiers" },
      lines: [
        {
          line_id: "linha-1",
          name: { pt: "Linha" },
          slug: { pt: "linha" },
          order: 0,
        },
      ],
      icon_library_id: null,
      all_products_cover_library_id: null,
    };
    render(<CategoryForm categoryId="category-1" />);
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
        "Amplificadores",
      ),
    );
    expect(screen.getByText("Linhas: 1")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Amplificadores Pro" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Path público" }), {
      target: { value: "amps" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        "category-1",
        expect.objectContaining({
          name: { pt: "Amplificadores Pro", en: "Amplifiers" },
          slug: { pt: "amps", en: "amplifiers" },
        }),
      ),
    );
    expect(mocks.success).toHaveBeenCalledWith("Categoria salva");

    fireEvent.click(screen.getByRole("button", { name: "Excluir categoria" }));
    await waitFor(() =>
      expect(mocks.remove).toHaveBeenCalledWith("category-1"),
    );
    expect(mocks.deleted).toHaveBeenCalledWith("Amplificadores Pro");
    expect(mocks.replace).toHaveBeenCalledWith("/admin/categorias");
  });

  it("renders loading and recoverable query error states", () => {
    mocks.loading = true;
    const loading = render(<CategoryForm categoryId="category-1" />);
    expect(screen.getByText(/carregando/i)).toBeInTheDocument();
    loading.unmount();
    mocks.loading = false;
    mocks.error = true;
    render(<CategoryForm categoryId="category-1" />);
    expect(
      screen.getByText(
        "Não foi possível carregar a categoria. Tente novamente.",
      ),
    ).toBeInTheDocument();
  });
});
