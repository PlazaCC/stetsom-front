import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { LegalPage } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LegalPagesContent } from "./legal-pages-content";

const mocks = vi.hoisted(() => ({
  pages: [] as LegalPage[],
  post: vi.fn(),
  patch: vi.fn(),
  remove: vi.fn(),
  invalidate: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  deleteApiLegalPagesId: mocks.remove,
  getGetApiLegalPagesQueryKey: () => ["legal-pages"],
  patchApiLegalPagesId: mocks.patch,
  postApiLegalPages: mocks.post,
  useGetApiLegalPages: () => ({ data: mocks.pages, isLoading: false }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => Promise<unknown>;
    onSuccess?: (value: never) => unknown;
    onError?: (error: Error) => unknown;
  }) => ({
    isPending: false,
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
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    label,
    activeLocale,
    value,
    onChange,
  }: {
    label: string;
    activeLocale: "pt" | "en" | "es";
    value: Record<string, string>;
    onChange: (value: Record<string, string>) => void;
  }) => (
    <label>
      {label}
      <input
        aria-label={label}
        value={value[activeLocale] ?? ""}
        onChange={(event) =>
          onChange({ ...value, [activeLocale]: event.target.value })
        }
      />
    </label>
  ),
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
    onCheckedChange,
  }: {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
  }) => (
    <input
      aria-label="Publicado"
      type="checkbox"
      checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));

const page: LegalPage = {
  id: "privacy",
  semantic_key: null,
  slug: { pt: "privacidade", en: "privacy" },
  title: { pt: "Privacidade", en: "Privacy" },
  content: { pt: "<p>Conteúdo</p>", en: "<p>Content</p>" },
  order: 0,
  published: true,
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
};

beforeEach(() => {
  mocks.pages = [];
  for (const fn of [
    mocks.post,
    mocks.patch,
    mocks.remove,
    mocks.invalidate,
    mocks.success,
    mocks.error,
  ])
    fn.mockReset();
});

describe("LegalPagesContent", () => {
  it("creates a localized page and reports required Portuguese fields", async () => {
    mocks.post.mockResolvedValue({
      ...page,
      id: "created",
      slug: { pt: "politica-de-privacidade" },
      title: { pt: "Política de Privacidade" },
    });
    render(<LegalPagesContent />);
    expect(
      screen.getByText("Nenhuma página legal cadastrada."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Nova" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(mocks.error).toHaveBeenCalledWith("Informe um slug.");

    fireEvent.change(screen.getByRole("textbox", { name: "Slug (URL)" }), {
      target: { value: "politica" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(mocks.error).toHaveBeenCalledWith(
      "O título em português é obrigatório.",
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Título" }), {
      target: { value: "Política" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(mocks.error).toHaveBeenCalledWith(
      "O conteúdo em português é obrigatório.",
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Conteúdo legal" }), {
      target: { value: "<p>Texto <script>alert(1)</script></p>" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() =>
      expect(mocks.post).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: { pt: "politica" },
          title: { pt: "Política" },
          content: { pt: "<p>Texto </p>" },
          order: 0,
          published: false,
        }),
      ),
    );
    expect(mocks.success).toHaveBeenCalledWith("Página salva com sucesso");
  });

  it("shows one locale at a time, reorders, edits and confirms page deletion", async () => {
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
    render(<LegalPagesContent />);
    fireEvent.click(
      screen.getByRole("button", { name: /Privacidade\/privacidade/ }),
    );
    expect(screen.getByRole("textbox", { name: "Título" })).toHaveValue(
      "Privacidade",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Inglês: tradução preenchida" }),
    );
    expect(screen.getByRole("textbox", { name: "Título" })).toHaveValue(
      "Privacy",
    );
    expect(screen.getByRole("textbox", { name: "Conteúdo legal" })).toHaveValue(
      "<p>Content</p>",
    );
    expect(
      screen.getByRole("button", { name: "Português: tradução preenchida" }),
    ).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(
      screen.getAllByRole("button", { name: "Mover para baixo" })[0]!,
    );
    await waitFor(() => expect(mocks.patch).toHaveBeenCalledTimes(3));
    expect(mocks.patch).toHaveBeenNthCalledWith(1, "privacy", { order: -1 });

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith(
        "privacy",
        expect.objectContaining({ published: true }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Ações" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Excluir página" }));
    fireEvent.click(screen.getByRole("button", { name: "Sim, excluir" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith("privacy"));
    expect(mocks.success).toHaveBeenCalledWith("Página removida");
  });
});
