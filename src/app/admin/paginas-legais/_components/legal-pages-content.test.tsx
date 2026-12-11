import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { LegalPage } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { LegalPagesContent } from "./legal-pages-content";
import { LegalPageEditor } from "./legal-page-editor";

const mocks = vi.hoisted(() => ({
  pages: [] as LegalPage[],
  getPages: vi.fn(),
  post: vi.fn(),
  push: vi.fn(),
  patch: vi.fn(),
  remove: vi.fn(),
  invalidate: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  apiError: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));

vi.mock("@/api/stetsom", () => ({
  deleteApiLegalPagesId: mocks.remove,
  getGetApiLegalPagesQueryKey: () => ["legal-pages"],
  patchApiLegalPagesId: mocks.patch,
  postApiLegalPages: mocks.post,
  useGetApiLegalPages: mocks.getPages,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => Promise<unknown>;
    onSuccess?: (value: never) => unknown;
    onError?: (error: Error) => unknown;
  }) => ({
    isPending: false,
    mutateAsync: async (value: never) => {
      try {
        const result = await options.mutationFn(value);
        await options.onSuccess?.(result as never);
        return result;
      } catch (error) {
        options.onError?.(error as Error);
        throw error;
      }
    },
    mutate: async (value: never) => {
      try {
        const result = await options.mutationFn(value);
        await options.onSuccess?.(result as never);
      } catch (error) {
        options.onError?.(error as Error);
      }
    },
  }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.success, error: mocks.error },
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ apiError: mocks.apiError }),
}));
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    value,
    onChange,
    type,
    availableLocales,
  }: {
    label: string;
    value: Record<string, string>;
    onChange: (value: Record<string, string>) => void;
    type?: string;
    availableLocales?: readonly ("pt" | "en" | "es")[];
  }) => {
    const [locale, setLocale] = useState<"pt" | "en" | "es">("pt");
    const locales = availableLocales ?? ["pt", "en", "es"];
    const activeLocale = locales.includes(locale)
      ? locale
      : (locales[0] ?? "pt");
    return (
      <div>
        {locales.map((item) => (
          <button
            key={item}
            type="button"
            aria-label={`${label} ${item.toUpperCase()}`}
            onClick={() => setLocale(item)}
          >
            {item.toUpperCase()}
          </button>
        ))}
        <label>
          {label}
          <input
            aria-label={label}
            type={type ?? "text"}
            value={value[activeLocale] ?? ""}
            onChange={(event) =>
              onChange({ ...value, [activeLocale]: event.target.value })
            }
          />
        </label>
      </div>
    );
  },
}));
vi.mock("@/components/editor/legal/legal-editor", () => ({
  LegalEditor: ({
    initialHTML,
    onChange,
  }: {
    initialHTML: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-label="Conteúdo legal"
      value={initialHTML}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));
vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    disabled,
    onCheckedChange,
    "aria-label": label,
  }: {
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      aria-label={label ?? "Publicado"}
      type="checkbox"
      disabled={disabled}
      checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));

const page: LegalPage = {
  id: "privacy",
  semantic_key: null,
  kind: "PAGE",
  url: null,
  slug: { pt: "privacidade", en: "privacy" },
  available_locales: ["pt", "en"],
  title: { pt: "Privacidade", en: "Privacy" },
  content: { pt: "<p>Conteúdo</p>", en: "<p>Content</p>" },
  order: 0,
  published: true,
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
};

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
  mocks.pages = [];
  mocks.getPages.mockReset();
  mocks.getPages.mockImplementation(() => ({
    data: mocks.pages,
    isPending: false,
    isError: false,
  }));
  for (const fn of [
    mocks.post,
    mocks.push,
    mocks.patch,
    mocks.remove,
    mocks.invalidate,
    mocks.success,
    mocks.error,
    mocks.apiError,
  ])
    fn.mockReset();
});

describe("Páginas Legais", () => {
  it("links to the dedicated creation and editing pages", () => {
    const { rerender } = render(<LegalPagesContent />);
    expect(
      screen.getByRole("link", { name: "Nova página legal" }),
    ).toHaveAttribute("href", "/painel-web/paginas-legais/novo");

    mocks.pages = [page];
    rerender(<LegalPagesContent />);
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/painel-web/paginas-legais/privacy",
    );
  });

  it("keeps loading while the initial query is paused and opens the form when it resolves", () => {
    mocks.getPages.mockReturnValueOnce({
      data: undefined,
      fetchStatus: "paused",
      isLoading: false,
      isPending: true,
      isError: false,
    });
    const { rerender } = render(<LegalPageEditor id={page.id} />);
    expect(
      screen.getByRole("status", { name: "Carregando formulário" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    mocks.pages = [page];
    rerender(<LegalPageEditor id={page.id} />);
    expect(screen.getByDisplayValue("Privacidade")).toBeInTheDocument();
  });

  it("shows an alert when the initial query fails", () => {
    mocks.getPages.mockReturnValueOnce({
      data: undefined,
      isPending: false,
      isError: true,
    });
    render(<LegalPageEditor id={page.id} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar páginas legais.",
    );
  });

  it("shows a missing item when opening an unknown edit URL", () => {
    render(<LegalPageEditor id="missing" />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Item do rodapé não encontrado.",
    );
  });
  it("creates a page with one complete non-Portuguese locale", async () => {
    mocks.post.mockResolvedValue({
      ...page,
      id: "created",
      slug: { pt: "politica-de-privacidade" },
      title: { pt: "Política de Privacidade" },
    });
    render(<LegalPageEditor />);
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Disponível em Inglês" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Disponível em Português" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Texto no rodapé EN" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Texto no rodapé" }), {
      target: { value: "Privacy" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Slug (URL) EN" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Slug (URL)" }), {
      target: { value: "privacy" },
    });
    fireEvent.click(screen.getByRole("tab", { name: "EN" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Conteúdo legal" }), {
      target: { value: "<p>Privacy</p>" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar item" }));
    await waitFor(() =>
      expect(mocks.post).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: { en: "privacy" },
          available_locales: ["en"],
          title: { en: "Privacy" },
          content: { en: "<p>Privacy</p>" },
          order: 0,
          published: false,
        }),
      ),
    );
    expect(mocks.success).toHaveBeenCalledWith(
      "Configuração salva com sucesso",
    );
    expect(mocks.push).toHaveBeenCalledWith("/painel-web/paginas-legais");
  });

  it("creates a page with only Brazilian Portuguese fields", async () => {
    mocks.post.mockResolvedValue(page);
    render(<LegalPageEditor />);
    fireEvent.change(screen.getByRole("textbox", { name: "Texto no rodapé" }), {
      target: { value: "Política PTBR" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Slug (URL)" }), {
      target: { value: "politica-privacidade-br" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Conteúdo legal" }), {
      target: { value: "<p>Teste BR política</p>" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar item" }));
    await waitFor(() =>
      expect(mocks.post).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "PAGE",
          slug: { pt: "politica-privacidade-br" },
          title: { pt: "Política PTBR" },
          content: { pt: "<p>Teste BR política</p>" },
        }),
      ),
    );
  });

  it("shows localized fields, reorders with the shared control and confirms deletion", async () => {
    mocks.pages = [
      page,
      {
        ...page,
        id: "terms",
        slug: { pt: "termos" },
        title: { pt: "Termos" },
        order: 1,
      },
    ];
    mocks.patch.mockResolvedValue(page);
    mocks.remove.mockResolvedValue(undefined);
    render(<LegalPageEditor id={page.id} />);
    expect(
      screen.queryByRole("button", { name: "Texto no rodapé ES" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "ES" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Texto no rodapé" }),
    ).toHaveValue("Privacidade");
    fireEvent.click(screen.getByRole("button", { name: "Texto no rodapé EN" }));
    expect(
      screen.getByRole("textbox", { name: "Texto no rodapé" }),
    ).toHaveValue("Privacy");
    fireEvent.click(screen.getByRole("tab", { name: "EN" }));
    expect(screen.getByRole("textbox", { name: "Conteúdo legal" })).toHaveValue(
      "<p>Content</p>",
    );

    fireEvent.click(
      screen.getByRole("button", { name: /1 de 2.*Alterar posição/ }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Mover item da posição 1 para baixo",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar posição" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Alterar posição no rodapé" }),
      ).not.toBeInTheDocument(),
    );
    expect(mocks.patch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith("privacy", { order: 1 }),
    );
    expect(mocks.patch).toHaveBeenCalledWith("terms", { order: 0 });

    fireEvent.click(screen.getByRole("button", { name: "Ações" }));
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "Excluir item" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Sim, excluir" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("privacy"));
    expect(mocks.success).toHaveBeenCalledWith("Item removido");
  });

  it("uses the shared API error toast for status and deletion failures", async () => {
    mocks.pages = [page];
    mocks.patch.mockRejectedValue(new Error("status unavailable"));
    mocks.remove.mockRejectedValue(new Error("delete unavailable"));
    const { rerender } = render(<LegalPagesContent />);

    fireEvent.click(
      screen.getByRole("switch", { name: "Despublicar Privacidade" }),
    );
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível atualizar o status.",
      ),
    );

    rerender(<LegalPageEditor id={page.id} />);
    fireEvent.click(screen.getByRole("button", { name: "Ações" }));
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "Excluir item" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Sim, excluir" }));
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível remover o item.",
      ),
    );
  });

  it("creates a direct footer link without page content", async () => {
    mocks.post.mockResolvedValue({
      ...page,
      id: "external",
      kind: "LINK",
      url: "https://example.com",
    });
    render(<LegalPageEditor />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Link direto" }));
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Disponível em Inglês" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Disponível em Português" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Texto no rodapé EN" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Texto no rodapé" }), {
      target: { value: "Parceiros" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "URL do link" }), {
      target: { value: "https://example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar item" }));
    await waitFor(() =>
      expect(mocks.post).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "LINK",
          url: "https://example.com",
          available_locales: ["en"],
          title: { en: "Parceiros" },
        }),
      ),
    );
    expect(mocks.post.mock.calls[0]?.[0]).not.toHaveProperty("content");
  });

  it("updates an incomplete page as a direct link and preserves page draft data while switching", async () => {
    const incompletePage = {
      ...page,
      available_locales: ["pt", "es"] as LegalPage["available_locales"],
      slug: { pt: "", es: "" },
      title: { pt: "Privacidade", en: "Privacy", es: "Privacidad" },
      content: { pt: "<p>Conteúdo anterior</p>", es: "" },
    };
    mocks.pages = [incompletePage];
    mocks.patch.mockResolvedValue({
      ...incompletePage,
      kind: "LINK",
      url: "https://example.com",
    });
    render(<LegalPageEditor id={incompletePage.id} />);

    const directLinkToggle = screen.getByRole("checkbox", {
      name: "Link direto",
    });
    fireEvent.click(directLinkToggle);
    fireEvent.change(screen.getByRole("textbox", { name: "URL do link" }), {
      target: { value: "https://example.com" },
    });
    fireEvent.click(directLinkToggle);
    expect(screen.getByRole("textbox", { name: "Slug (URL)" })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Conteúdo legal" })).toHaveValue(
      "<p>Conteúdo anterior</p>",
    );
    fireEvent.click(directLinkToggle);

    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith(
        "privacy",
        expect.objectContaining({
          kind: "LINK",
          url: "https://example.com",
          available_locales: ["pt", "es"],
          title: { pt: "Privacidade", en: "Privacy", es: "Privacidad" },
          content: { pt: "<p>Conteúdo anterior</p>" },
        }),
      ),
    );
    expect(mocks.patch.mock.calls[0]?.[1]).not.toHaveProperty("slug");
  });
});
