import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Attribute, AttributeGroup, Template } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TemplateForm } from "./template-form";

const mocks = vi.hoisted(() => ({
  templates: [] as Template[],
  loading: false,
  attributes: [] as Attribute[],
  groups: [] as AttributeGroup[],
  categories: [{ id: "category-1", name: { pt: "Áudio" } }],
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  download: vi.fn(),
  invalidate: vi.fn(),
  push: vi.fn(),
  success: vi.fn(),
  deleted: vi.fn(),
  error: vi.fn(),
  apiError: vi.fn(),
  capture: vi.fn(),
  clear: vi.fn(),
  categoryError: undefined as string | undefined,
}));

vi.mock("@/api/stetsom", () => ({
  deleteApiTemplatesId: mocks.remove,
  getGetApiTemplatesQueryKey: () => ["templates"],
  patchApiTemplatesId: mocks.update,
  postApiTemplates: mocks.create,
  useGetApiTemplates: () => ({
    data: mocks.templates,
    isLoading: mocks.loading,
  }),
  useGetApiAttributes: () => ({ data: mocks.attributes }),
  useGetApiAttributeGroups: () => ({ data: mocks.groups }),
  useGetApiCategoriesAdmin: () => ({ data: mocks.categories }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value?: never) => unknown | Promise<unknown>;
    onSuccess?: (value: unknown) => unknown;
    onError?: (error: unknown) => unknown;
  }) => ({
    isPending: false,
    mutate: async (value?: never) => {
      try {
        const result = await options.mutationFn(value);
        await options.onSuccess?.(result);
      } catch (error) {
        options.onError?.(error);
      }
    },
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({
    success: mocks.success,
    deleted: mocks.deleted,
    error: mocks.error,
    apiError: mocks.apiError,
  }),
}));
vi.mock("@/lib/forms/api-form-errors", () => ({
  useApiFormErrors: () => ({
    errors: {},
    capture: mocks.capture,
    clear: mocks.clear,
    get: (field: string) =>
      field === "category_id" ? mocks.categoryError : undefined,
  }),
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
vi.mock("@/app/admin/_components/crud/admin-form-section", () => ({
  AdminFormSection: ({
    title,
    description,
    children,
  }: {
    title: string;
    description?: string;
    children: React.ReactNode;
  }) => (
    <section>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </section>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-input", () => ({
  AdminLabel: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
  AdminSelect: (props: React.SelectHTMLAttributes<HTMLSelectElement>) => (
    <select {...props} />
  ),
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onBack,
    onPrimary,
    primaryLabel,
    isPrimaryDisabled,
    deleteAction,
  }: {
    onBack: () => void;
    onPrimary: () => void;
    primaryLabel: string;
    isPrimaryDisabled?: boolean;
    deleteAction?: { label: string; onConfirm: () => void };
  }) => (
    <footer>
      <button type="button" onClick={onBack}>
        Voltar
      </button>
      <button type="button" onClick={onPrimary} disabled={isPrimaryDisabled}>
        {primaryLabel}
      </button>
      {deleteAction && (
        <button type="button" onClick={deleteAction.onConfirm}>
          {deleteAction.label}
        </button>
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
    value: Record<string, string>;
    onChange: (value: Record<string, string>) => void;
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
vi.mock("@/app/admin/_components/crud/sortable-list", () => ({
  SortableList: ({
    items,
    renderItem,
    onReorder,
  }: {
    items: unknown[];
    renderItem: (item: never, handle: null) => React.ReactNode;
    onReorder?: (items: unknown[]) => void;
  }) => {
    const groupList = items.some(
      (item) => typeof item === "object" && item !== null && "group_id" in item,
    );
    return (
      <div>
        {items.map((item, index) => (
          <div key={index}>{renderItem(item as never, null)}</div>
        ))}
        {onReorder && (
          <button type="button" onClick={() => onReorder([...items].reverse())}>
            Reordenar {groupList ? "grupos" : "atributos"}
          </button>
        )}
      </div>
    );
  },
}));
vi.mock("@/app/admin/_components/spec-sheets/download-spec-sheet", () => ({
  downloadTemplateSpecSheet: mocks.download,
  specSheetFilename: (name: string) => `${name}.xlsx`,
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    children,
    onValueChange,
  }: {
    children: React.ReactNode;
    onValueChange?: (value: string) => void;
  }) => (
    <div
      onClick={(event) => {
        const item = (event.target as HTMLElement).closest<HTMLElement>(
          "[data-select-value]",
        );
        if (item?.dataset.selectValue)
          onValueChange?.(item.dataset.selectValue);
      }}
    >
      {children}
    </div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectItem: ({
    value,
    children,
  }: {
    value: string;
    children: React.ReactNode;
  }) => (
    <button type="button" data-select-value={value}>
      {children}
    </button>
  ),
  SelectTrigger: ({
    children,
    ...props
  }: {
    children: React.ReactNode;
    "aria-label"?: string;
  }) => (
    <button type="button" aria-label={props["aria-label"]}>
      {children}
    </button>
  ),
  SelectValue: ({ placeholder }: { placeholder?: string }) => (
    <span>{placeholder}</span>
  ),
}));

const attribute = (id: string, name: string): Attribute => ({
  id,
  name: { pt: name },
  created_at: "",
  updated_at: "",
});
const group = (id: string, name: string): AttributeGroup => ({
  id,
  name: { pt: name },
  created_at: "",
  updated_at: "",
});
const template: Template = {
  id: "template-1",
  category_id: "category-1",
  name: { pt: "Saída", en: "Output" },
  created_at: "",
  updated_at: "",
  groups: [
    {
      group_id: "group-2",
      order: 1,
      attributes: [{ attribute_id: "attribute-2", order: 0 }],
    },
    {
      group_id: "group-1",
      order: 0,
      attributes: [{ attribute_id: "attribute-1", order: 0 }],
    },
  ],
};

beforeEach(() => {
  mocks.categoryError = undefined;
  mocks.templates = [];
  mocks.loading = false;
  mocks.attributes = [
    attribute("attribute-1", "Potência"),
    attribute("attribute-2", "Impedância"),
  ];
  mocks.groups = [group("group-1", "Alimentação"), group("group-2", "Saída")];
  for (const mock of [
    mocks.create,
    mocks.update,
    mocks.remove,
    mocks.download,
    mocks.invalidate,
    mocks.push,
    mocks.success,
    mocks.deleted,
    mocks.error,
    mocks.apiError,
    mocks.capture,
    mocks.clear,
  ])
    mock.mockReset();
  mocks.create.mockResolvedValue({});
  mocks.update.mockResolvedValue({});
  mocks.remove.mockResolvedValue({});
  mocks.download.mockResolvedValue(undefined);
});

describe("TemplateForm", () => {
  it("associates a rejected category change with the selector", () => {
    mocks.categoryError = "Este template tem produtos vinculados.";
    render(<TemplateForm mode="create" categoryId="category-1" />);
    const category = screen.getByRole("combobox");
    expect(category).toHaveAccessibleDescription(mocks.categoryError);
    expect(category).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(category, { target: { value: "" } });
    expect(mocks.clear).toHaveBeenCalledWith("category_id");
  });

  it("requires a category before saving a new template", () => {
    render(<TemplateForm mode="create" categoryId="" />);
    const save = screen.getByRole("button", { name: "Salvar" });
    expect(save).toBeDisabled();
    const category = screen.getByRole("combobox");
    fireEvent.change(category, { target: { value: "category-1" } });
    expect(save).toBeEnabled();
    fireEvent.change(category, { target: { value: "" } });
    expect(save).toBeDisabled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("waits for edit data and explains when the template cannot be found", () => {
    mocks.loading = true;
    const view = render(
      <TemplateForm
        mode="edit"
        categoryId="category-1"
        templateId="template-1"
      />,
    );
    expect(
      screen.getByRole("status", { name: "Carregando formulário" }),
    ).toBeInTheDocument();
    mocks.loading = false;
    view.rerender(
      <TemplateForm mode="edit" categoryId="category-1" templateId="missing" />,
    );
    expect(screen.getByText("Template não encontrado.")).toBeInTheDocument();
  });

  it("requires attributes in every group and creates an ordered localized template", async () => {
    render(<TemplateForm mode="create" categoryId="category-1" />);
    expect(screen.getByText("Áudio")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Amplificador" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(mocks.error).toHaveBeenCalledWith(
      'O grupo "Alimentação" está vazio',
      "Adicione atributos a ele ou remova o grupo.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Potência" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith({
        name: { pt: "Amplificador" },
        category_id: "category-1",
        groups: [
          {
            group_id: "group-1",
            order: 0,
            attributes: [{ attribute_id: "attribute-1", order: 0 }],
          },
        ],
      }),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["templates"] });
    expect(mocks.success).toHaveBeenCalledWith("Template criado");
    expect(mocks.push).toHaveBeenCalledWith("/painel-web/templates");
  });

  it("hydrates groups and attributes in saved order, enables export until edits, and updates the template", async () => {
    mocks.templates = [template];
    render(
      <TemplateForm
        mode="edit"
        categoryId="category-1"
        templateId="template-1"
      />,
    );
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Saída");
    expect(screen.getAllByText("Alimentação").length).toBeGreaterThan(0);
    expect(screen.getByText("Potência")).toBeInTheDocument();
    expect(screen.getByText("Impedância")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Baixar planilha modelo" }),
    ).toBeEnabled();
    fireEvent.click(
      screen.getByRole("button", { name: "Baixar planilha modelo" }),
    );
    await waitFor(() =>
      expect(mocks.download).toHaveBeenCalledWith("template-1", {
        filename: "Saída.xlsx",
      }),
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Nova saída" },
    });
    expect(
      screen.getByRole("button", { name: "Baixar planilha modelo" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        "template-1",
        expect.objectContaining({
          name: { pt: "Nova saída", en: "Output" },
          category_id: "category-1",
        }),
      ),
    );
    expect(mocks.success).toHaveBeenCalledWith("Template salvo");
  });

  it("moves attributes between groups, removes groups, and reports export errors", async () => {
    mocks.templates = [template];
    mocks.download.mockRejectedValueOnce(new Error("export failed"));
    render(
      <TemplateForm
        mode="edit"
        categoryId="category-1"
        templateId="template-1"
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Baixar planilha modelo" }),
    );
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível gerar a planilha",
      ),
    );

    fireEvent.click(
      screen.getAllByRole("button", { name: "Mover para outro grupo" })[0]!,
    );
    fireEvent.click(screen.getByRole("button", { name: "Saída" }));
    expect(mocks.clear).toHaveBeenCalledWith("groups");

    fireEvent.click(
      screen.getByRole("button", { name: "Remover o grupo Alimentação" }),
    );
    expect(screen.getAllByText("Alimentação")).toHaveLength(1); // Remains available as a group option.
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("template-1", {
        name: template.name,
        category_id: "category-1",
        groups: [
          {
            group_id: "group-2",
            order: 0,
            attributes: [
              { attribute_id: "attribute-2", order: 0 },
              { attribute_id: "attribute-1", order: 1 },
            ],
          },
        ],
      }),
    );
  });

  it("keeps create and edit data visible when either save request fails", async () => {
    const createError = new Error("create failed");
    mocks.create.mockRejectedValueOnce(createError);
    const view = render(<TemplateForm mode="create" categoryId="category-1" />);
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Amplificador" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Alimentação" }));
    fireEvent.click(screen.getByRole("button", { name: "Potência" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        createError,
        "Não foi possível criar o template",
      ),
    );
    expect(mocks.capture).toHaveBeenCalledWith(createError);
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Amplificador",
    );

    const updateError = new Error("update failed");
    mocks.templates = [template];
    mocks.update.mockRejectedValueOnce(updateError);
    view.rerender(
      <TemplateForm
        mode="edit"
        categoryId="category-1"
        templateId="template-1"
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Saída revisada" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenLastCalledWith(
        updateError,
        "Não foi possível salvar o template",
      ),
    );
    expect(mocks.capture).toHaveBeenLastCalledWith(updateError);
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue(
      "Saída revisada",
    );
  });

  it("persists reordered groups and completes a successful deletion", async () => {
    mocks.templates = [template];
    render(
      <TemplateForm
        mode="edit"
        categoryId="category-1"
        templateId="template-1"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Reordenar grupos" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        "template-1",
        expect.objectContaining({
          groups: [
            expect.objectContaining({ group_id: "group-2", order: 0 }),
            expect.objectContaining({ group_id: "group-1", order: 1 }),
          ],
        }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Excluir template" }));
    await waitFor(() =>
      expect(mocks.remove).toHaveBeenCalledWith("template-1"),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["templates"] });
    expect(mocks.deleted).toHaveBeenCalledWith("Saída");
    expect(mocks.push).toHaveBeenCalledWith("/painel-web/templates");
  });

  it("deletes an edited template and reports API failures", async () => {
    mocks.templates = [template];
    mocks.remove.mockRejectedValueOnce(new Error("delete failed"));
    render(
      <TemplateForm
        mode="edit"
        categoryId="category-1"
        templateId="template-1"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir template" }));
    await waitFor(() =>
      expect(mocks.remove).toHaveBeenCalledWith("template-1"),
    );
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível excluir o template",
      ),
    );
  });
});
