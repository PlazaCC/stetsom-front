import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { Attribute, Template } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StepSpecs } from "./step-specs";
import { initWizardState, newVariation, type WizardSpec } from "./wizard-store";

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  apiError: vi.fn(),
}));

vi.mock("@/app/admin/_components/spec-sheets/download-spec-sheet", () => ({
  downloadProductSpecSheet: mocks.download,
  specSheetFilename: (name: string) => `${name}.xlsx`,
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ apiError: mocks.apiError }),
}));
vi.mock("@/components/ui/combobox", () => ({
  Combobox: ({
    items,
    onValueChange,
    children,
  }: {
    items: Template[];
    onValueChange: (template: Template | null) => void;
    children: React.ReactNode;
  }) => (
    <div data-template-count={items.length}>
      <button type="button" onClick={() => onValueChange(items[0] ?? null)}>
        Aplicar primeiro template
      </button>
      {children}
    </div>
  ),
  ComboboxInput: ({ placeholder }: { placeholder: string }) => (
    <span>{placeholder}</span>
  ),
  ComboboxContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ComboboxEmpty: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
  ComboboxList: ({
    children,
  }: {
    children: React.ReactNode | ((item: Template) => React.ReactNode);
  }) => (
    <div>{typeof children === "function" ? children(template) : children}</div>
  ),
  ComboboxItem: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));
vi.mock("./spec-table", () => ({
  SpecTable: ({
    specs,
    locale,
    onChange,
  }: {
    specs: WizardSpec[];
    locale: string;
    onChange: (specs: WizardSpec[]) => void;
  }) => (
    <div
      data-testid="spec-table"
      data-locale={locale}
      data-spec-count={specs.length}
    >
      <button
        type="button"
        onClick={() =>
          onChange([
            ...specs,
            {
              id: "manual",
              attribute_id: "manual",
              group_id: "group",
              value: { pt: "" },
              order: specs.length,
              highlighted: false,
            },
          ])
        }
      >
        Adicionar especificação
      </button>
    </div>
  ),
}));
vi.mock("./variation-tabs", () => ({
  VariationTabs: ({
    activeId,
    onAdd,
    onRemove,
    onRename,
  }: {
    activeId: string;
    onAdd: () => void;
    onRemove: (id: string) => void;
    onRename: (id: string, label: string) => void;
  }) => (
    <div>
      <button type="button" onClick={onAdd}>
        Adicionar variação
      </button>
      <button type="button" onClick={() => onRename(activeId, "Novo nome")}>
        Renomear variação
      </button>
      <button type="button" onClick={() => onRemove(activeId)}>
        Remover variação ativa
      </button>
      <button type="button" onClick={() => onRemove("first")}>
        Remover primeira variação
      </button>
    </div>
  ),
}));
vi.mock("./spec-import-dialog", () => ({
  SpecImportDialog: ({
    onApply,
    onClose,
  }: {
    onApply: (variations: never[]) => void;
    onClose: () => void;
  }) => (
    <div role="dialog">
      <button type="button" onClick={() => onApply([])}>
        Aplicar importação vazia
      </button>
      <button
        type="button"
        onClick={() =>
          onApply([
            {
              id: "imported-variation",
              label: "Exportação",
              specs: [],
            } as never,
          ])
        }
      >
        Aplicar importação
      </button>
      <button type="button" onClick={onClose}>
        Fechar importação
      </button>
    </div>
  ),
}));

const attribute: Attribute = {
  id: "attribute-1",
  name: { pt: "Potência" },
  created_at: "",
  updated_at: "",
};
const template: Template = {
  id: "template-1",
  category_id: "category-1",
  name: { pt: "Som" },
  created_at: "",
  updated_at: "",
  groups: [
    {
      group_id: "group-late",
      order: 2,
      attributes: [{ attribute_id: "attribute-1", order: 2 }],
    },
    {
      group_id: "group-first",
      order: 1,
      attributes: [{ attribute_id: "attribute-1", order: 1 }],
    },
  ],
};
const otherTemplate: Template = {
  ...template,
  id: "other-template",
  category_id: "other",
};

beforeEach(() => vi.clearAllMocks());

describe("StepSpecs", () => {
  it("ignores a cleared template selection when no template is available", () => {
    const state = { ...initWizardState("create"), category_id: "category-1" };
    const dispatch = vi.fn();
    const onClearError = vi.fn();

    render(
      <StepSpecs
        state={state}
        dispatch={dispatch}
        attributes={[attribute]}
        attributeGroups={[]}
        templates={[]}
        onClearError={onClearError}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Aplicar primeiro template" }),
    );

    expect(dispatch).not.toHaveBeenCalled();
    expect(onClearError).not.toHaveBeenCalled();
  });

  it("guides the editor to choose a category before using templates and imports", () => {
    const onRequestTarget = vi.fn();
    render(
      <StepSpecs
        state={initWizardState("create")}
        dispatch={vi.fn()}
        attributes={[attribute]}
        attributeGroups={[]}
        templates={[template]}
        onRequestTarget={onRequestTarget}
      />,
    );
    expect(
      screen.getByText("Comece pelas informações do produto"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Selecione uma categoria primeiro"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Importar planilha" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Escolher categoria" }));
    expect(onRequestTarget).toHaveBeenCalledWith({
      kind: "general",
      field: "category",
    });
  });

  it("limits templates to the selected category and creates ordered empty specs", () => {
    const state = { ...initWizardState("create"), category_id: "category-1" };
    const dispatch = vi.fn();
    const onClearError = vi.fn();
    render(
      <StepSpecs
        state={state}
        dispatch={dispatch}
        attributes={[attribute]}
        attributeGroups={[]}
        templates={[otherTemplate, template]}
        errors={{ "variants.0.value.en": "Required" }}
        onClearError={onClearError}
      />,
    );
    expect(screen.getByTestId("spec-table")).toHaveAttribute(
      "data-spec-count",
      "0",
    );
    expect(
      screen.getByText("Monte as especificações técnicas"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Importar planilha" }),
    ).toBeEnabled();
    fireEvent.click(
      screen.getByRole("button", { name: "Aplicar primeiro template" }),
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "apply_template",
      templateId: "template-1",
      specs: [
        {
          id: "spec-tpl-attribute-1-0",
          attribute_id: "attribute-1",
          attribute_name: attribute.name,
          group_id: "group-first",
          value: { pt: "" },
          order: 0,
          highlighted: false,
        },
        {
          id: "spec-tpl-attribute-1-1",
          attribute_id: "attribute-1",
          attribute_name: attribute.name,
          group_id: "group-late",
          value: { pt: "" },
          order: 1,
          highlighted: false,
        },
      ],
    });
    expect(onClearError).toHaveBeenNthCalledWith(1, "variants");
    expect(onClearError).toHaveBeenNthCalledWith(2, "template_id");
  });

  it("updates variation state, locale and selected specs and handles spreadsheet export errors", async () => {
    const state = {
      ...initWizardState("edit"),
      productId: "product-1",
      category_id: "category-1",
      name: { pt: "Meu produto" },
    };
    const dispatch = vi.fn();
    const onClearError = vi.fn();
    mocks.download.mockRejectedValueOnce(new Error("offline"));
    render(
      <StepSpecs
        state={state}
        dispatch={dispatch}
        attributes={[attribute]}
        attributeGroups={[]}
        templates={[template]}
        onClearError={onClearError}
        compact
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar variação" }));
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: "set_variations" }),
    );
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: "set_active_variation" }),
    );
    expect(onClearError).toHaveBeenCalledWith("variants");
    fireEvent.click(screen.getByRole("button", { name: "Renomear variação" }));
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "set_variations",
        variations: [
          expect.objectContaining({
            id: "variation-default",
            label: "Novo nome",
          }),
        ],
      }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Remover variação ativa" }),
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "set_variations",
      variations: [],
    });

    fireEvent.click(screen.getByRole("tab", { name: "EN" }));
    expect(screen.getByTestId("spec-table")).toHaveAttribute(
      "data-locale",
      "en",
    );
    fireEvent.click(screen.getByRole("button", { name: "Exportar planilha" }));
    expect(mocks.download).toHaveBeenCalledWith("product-1", {
      filename: "Meu produto.xlsx",
    });
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível exportar a planilha",
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Importar planilha" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar importação" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Importar planilha" }));
    fireEvent.click(screen.getByRole("button", { name: "Aplicar importação" }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "set_variations",
      variations: [
        { id: "imported-variation", label: "Exportação", specs: [] },
      ],
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "set_active_variation",
      id: "imported-variation",
    });
    expect(onClearError).toHaveBeenCalledWith("variants");
  });

  it("activates the remaining variation on removal and accepts an empty import", async () => {
    mocks.download.mockResolvedValueOnce(undefined);
    const initial = initWizardState("edit");
    const state = {
      ...initial,
      productId: "product-1",
      category_id: "category-1",
      variations: [
        { ...initial.variations[0]!, id: "first", label: "1 Ohm" },
        { ...initial.variations[0]!, id: "active", label: "2 Ohms" },
      ],
      activeVariationId: "active",
    };
    const dispatch = vi.fn();

    render(
      <StepSpecs
        state={state}
        dispatch={dispatch}
        attributes={[attribute]}
        attributeGroups={[]}
        templates={[template]}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Remover variação ativa" }),
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "set_active_variation",
      id: "first",
    });

    fireEvent.click(screen.getByRole("button", { name: "Exportar planilha" }));
    await waitFor(() =>
      expect(mocks.download).toHaveBeenCalledWith("product-1", {
        filename: "produto.xlsx",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Importar planilha" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Aplicar importação vazia" }),
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "set_variations",
      variations: [],
    });
    expect(
      dispatch.mock.calls.filter(
        ([action]) =>
          (action as { type: string }).type === "set_active_variation",
      ),
    ).toHaveLength(1);
  });

  it("removes an inactive variation without changing the active selection", () => {
    const initial = initWizardState("edit");
    const state = {
      ...initial,
      category_id: "category-1",
      variations: [
        { ...initial.variations[0]!, id: "first", label: "1 Ohm" },
        { ...initial.variations[0]!, id: "active", label: "2 Ohms" },
      ],
      activeVariationId: "active",
    };
    const dispatch = vi.fn();

    render(
      <StepSpecs
        state={state}
        dispatch={dispatch}
        attributes={[attribute]}
        attributeGroups={[]}
        templates={[]}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Remover primeira variação" }),
    );

    expect(dispatch).toHaveBeenCalledWith({
      type: "set_variations",
      variations: [expect.objectContaining({ id: "active", label: "2 Ohms" })],
    });
    expect(
      dispatch.mock.calls.some(
        ([action]) =>
          (action as { type: string }).type === "set_active_variation",
      ),
    ).toBe(false);
  });

  it("navigates to the variation and locale that contain a validation error", () => {
    vi.useFakeTimers();
    const base = initWizardState("create");
    const secondVariation = newVariation(2);
    const state = {
      ...base,
      category_id: "category-1",
      variations: [...base.variations, secondVariation],
    };
    const dispatch = vi.fn();

    render(
      <StepSpecs
        state={state}
        dispatch={dispatch}
        attributes={[attribute]}
        attributeGroups={[]}
        templates={[template]}
        errors={{ "variants.1.value.es": "Required" }}
      />,
    );

    act(() => vi.runOnlyPendingTimers());

    expect(dispatch).toHaveBeenCalledWith({
      type: "set_active_variation",
      id: secondVariation.id,
    });
    expect(screen.getByTestId("spec-table")).toHaveAttribute(
      "data-locale",
      "es",
    );
    vi.useRealTimers();
  });
});
