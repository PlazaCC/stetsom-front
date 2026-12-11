import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  faqQuery,
  createFaq,
  updateFaq,
  deleteFaq,
  reorderFaqs,
  invalidateQueries,
} = vi.hoisted(() => ({
  faqQuery: vi.fn(),
  createFaq: vi.fn(),
  updateFaq: vi.fn(),
  deleteFaq: vi.fn(),
  reorderFaqs: vi.fn(),
  invalidateQueries: vi.fn(),
}));

vi.mock("@/api/stetsom/endpoints/faq/faq", () => ({
  deleteApiFaqsId: deleteFaq,
  getGetApiFaqsAdminQueryKey: () => ["faqs"],
  patchApiFaqsId: updateFaq,
  patchApiFaqsReorder: reorderFaqs,
  postApiFaqs: createFaq,
  useGetApiFaqsAdmin: faqQuery,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries }),
  useMutation: ({
    mutationFn,
    onSuccess,
  }: {
    mutationFn: (value: unknown) => Promise<unknown>;
    onSuccess?: () => void;
  }) => ({
    isPending: false,
    mutate: (value: unknown, options?: { onSuccess?: () => void }) => {
      void mutationFn(value).then(() => {
        onSuccess?.();
        options?.onSuccess?.();
      });
    },
  }),
}));
vi.mock("@/app/admin/_components/crud/sortable-list", () => ({
  SortableList: ({
    items,
    getId,
    renderItem,
    onReorder,
  }: {
    items: AdminFaqItem[];
    getId: (item: AdminFaqItem) => string;
    renderItem: (
      item: AdminFaqItem,
      handle: React.ReactNode,
    ) => React.ReactNode;
    onReorder: (items: AdminFaqItem[]) => void;
  }) => (
    <div>
      {items.map((item) => (
        <div key={getId(item)}>{renderItem(item, <span />)}</div>
      ))}
      <button onClick={() => onReorder([...items].reverse())}>
        Reordenar teste
      </button>
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({
    open,
    title,
    onConfirm,
    onCancel,
  }: {
    open: boolean;
    title: string;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog" aria-label={title}>
        <button onClick={onConfirm}>Confirmar remoção</button>
        <button onClick={onCancel}>Cancelar remoção</button>
      </div>
    ) : null,
}));

import type { AdminFaqItem } from "@/api/stetsom/model";
import type { FieldSpec } from "./section-field-spec";
import { FaqItemsField } from "./faq-items-field";

const field = {
  kind: "faq-items",
  key: "faqs",
  label: "Perguntas frequentes",
  addLabel: "Adicionar pergunta",
  itemFields: [],
} as FieldSpec & { kind: "faq-items" };

const faq = (id: string, question: string): AdminFaqItem => ({
  id,
  q: { pt: question, en: `${question} EN` },
  a: { pt: "Resposta", en: "Answer" },
  order: 0,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
});

beforeEach(() => {
  vi.resetAllMocks();
  createFaq.mockResolvedValue({});
  updateFaq.mockResolvedValue({});
  deleteFaq.mockResolvedValue({});
  reorderFaqs.mockResolvedValue({});
  invalidateQueries.mockResolvedValue(undefined);
  faqQuery.mockReturnValue({ data: [], isError: false, isLoading: false });
});

describe("FaqItemsField", () => {
  it("shows loading and error states, then offers an empty state action", () => {
    faqQuery.mockReturnValueOnce({
      data: undefined,
      isLoading: true,
      isError: false,
    });
    const { rerender } = render(<FaqItemsField field={field} />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando conteúdo");

    faqQuery.mockReturnValueOnce({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    rerender(<FaqItemsField field={field} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar",
    );

    faqQuery.mockReturnValueOnce({
      data: [],
      isLoading: false,
      isError: false,
    });
    rerender(<FaqItemsField field={field} />);
    expect(screen.getByText("Nenhuma pergunta cadastrada")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Adicionar pergunta" }),
    ).toBeInTheDocument();
  });

  it("adds one FAQ with independent locale selectors for question and answer", async () => {
    render(<FaqItemsField field={field} />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar pergunta" }));

    expect(screen.getAllByRole("tab")).toHaveLength(6);
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Pergunta" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Resposta" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Pergunta" }), {
      target: { value: "How do I install it?" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Resposta" }), {
      target: { value: "Follow the manual." },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
      await Promise.resolve();
    });

    expect(createFaq).toHaveBeenCalledWith({
      q: { pt: "", en: "How do I install it?" },
      a: { pt: "", en: "Follow the manual." },
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["faqs"] });
    expect(
      screen.queryByRole("textbox", { name: "Pergunta" }),
    ).not.toBeInTheDocument();
  });

  it("edits, reorders, and removes an existing FAQ with explicit controls", async () => {
    faqQuery.mockReturnValue({
      data: [faq("faq-1", "Como instalar?"), faq("faq-2", "Qual a garantia?")],
      isError: false,
      isLoading: false,
    });
    render(<FaqItemsField field={field} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Editar" })[0]!);
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Pergunta" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Pergunta" }), {
      target: { value: "How to install?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(updateFaq).toHaveBeenCalledWith("faq-1", {
      q: { pt: "Como instalar?", en: "How to install?" },
      a: { pt: "Resposta", en: "Answer" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Reordenar teste" }));
    expect(reorderFaqs).toHaveBeenCalledWith({
      items: [
        { id: "faq-2", order: 0 },
        { id: "faq-1", order: 1 },
      ],
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Remover pergunta: Como instalar?" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Remover esta pergunta?" }),
    ).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Confirmar remoção" }),
      );
      await Promise.resolve();
    });
    expect(deleteFaq).toHaveBeenCalledWith("faq-1");
  });

  it("keeps FAQ add and edit forms mutually exclusive", () => {
    faqQuery.mockReturnValue({
      data: [faq("faq-1", "Como instalar?")],
      isError: false,
      isLoading: false,
    });
    render(<FaqItemsField field={field} />);

    fireEvent.click(screen.getByRole("button", { name: "Adicionar pergunta" }));
    expect(
      screen.getByRole("button", { name: "Adicionar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Editar" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));

    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Adicionar pergunta" }),
    ).not.toBeInTheDocument();
  });
});
