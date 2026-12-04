import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { initWizardState } from "./wizard-store";

vi.mock("@/app/admin/_components/crud/block-manager", () => ({
  BlockManager: ({
    onChange,
    onSelectChange,
    onMenuOpenChange,
    selectedId,
    menuOpen,
    insertIndex,
  }: {
    onChange: (blocks: unknown[]) => void;
    onSelectChange: (id: string | null) => void;
    onMenuOpenChange: (open: boolean) => void;
    selectedId: string | null;
    menuOpen: boolean;
    insertIndex: number | null;
  }) => (
    <section>
      <output data-testid="block-state">
        {JSON.stringify({ selectedId, menuOpen, insertIndex })}
      </output>
      <button type="button" onClick={() => onSelectChange("block-2")}>
        Selecionar bloco
      </button>
      <button type="button" onClick={() => onMenuOpenChange(true)}>
        Adicionar bloco
      </button>
      <button type="button" onClick={() => onChange([{ id: "block-1" }])}>
        Alterar blocos
      </button>
    </section>
  ),
}));
vi.mock("./general-editor", () => ({
  GeneralEditor: () => <p>Editor geral</p>,
}));
vi.mock("./step-files", () => ({ StepFiles: () => <p>Editor de arquivos</p> }));
vi.mock("./step-publish", () => ({
  StepPublish: () => <p>Editor de publicação</p>,
}));
vi.mock("./step-specs", () => ({
  StepSpecs: ({
    onRequestTarget,
  }: {
    onRequestTarget?: (target: { kind: "general"; field: "category" }) => void;
  }) => (
    <section>
      <p>Editor de especificações</p>
      <button
        type="button"
        onClick={() =>
          onRequestTarget?.({ kind: "general", field: "category" })
        }
      >
        Escolher categoria
      </button>
    </section>
  ),
}));

import type { Attribute, AttributeGroup, Template } from "@/api/stetsom/model";
import { EditorPanel } from "./editor-panel";
import type { EditorTarget } from "./editor-target";

const data = {
  state: initWizardState("edit"),
  dispatch: vi.fn(),
  categories: [],
  lines: [],
  attributes: [] as Attribute[],
  attributeGroups: [] as AttributeGroup[],
  templates: [] as Template[],
};

describe("EditorPanel", () => {
  it("routes section navigation to its matching editor and shows grouped validation counts", () => {
    const onSelectionChange = vi.fn();
    const errors = {
      category_id: "Selecione uma categoria.",
      "variants.0.value.en": "Informe a tradução.",
    };
    const { rerender } = render(
      <EditorPanel
        {...data}
        selection={{ kind: "general" }}
        onSelectionChange={onSelectionChange}
        errors={errors}
      />,
    );

    expect(screen.getByText("Editor geral")).toBeInTheDocument();
    expect(screen.getAllByLabelText("1 erros")).toHaveLength(2);

    const sections: Array<[string, EditorTarget, string]> = [
      ["Specs", { kind: "specs" }, "Editor de especificações"],
      ["Arquivos", { kind: "files" }, "Editor de arquivos"],
      ["Blocos", { kind: "blocks" }, "Selecionar bloco"],
      ["Publicar", { kind: "publish" }, "Editor de publicação"],
    ];
    for (const [label, target, content] of sections) {
      fireEvent.click(
        screen.getByRole("button", { name: new RegExp("^" + label) }),
      );
      expect(onSelectionChange).toHaveBeenLastCalledWith(target);
      rerender(
        <EditorPanel
          {...data}
          selection={target}
          onSelectionChange={onSelectionChange}
          errors={errors}
        />,
      );
      expect(screen.getByText(content)).toBeInTheDocument();
    }
  });

  it("passes block selection and insertion intents to the preview selection state", () => {
    const onSelectionChange = vi.fn();
    const dispatch = vi.fn();
    render(
      <EditorPanel
        {...data}
        selection={{ kind: "addBlock", index: 1 }}
        dispatch={dispatch}
        onSelectionChange={onSelectionChange}
      />,
    );

    expect(screen.getByTestId("block-state")).toHaveTextContent(
      JSON.stringify({ selectedId: null, menuOpen: true, insertIndex: 1 }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Selecionar bloco" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));
    fireEvent.click(screen.getByRole("button", { name: "Alterar blocos" }));

    expect(onSelectionChange).toHaveBeenNthCalledWith(1, {
      kind: "block",
      blockId: "block-2",
    });
    expect(onSelectionChange).toHaveBeenNthCalledWith(2, {
      kind: "addBlock",
      index: data.state.blocks.length,
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "set_blocks",
      blocks: [{ id: "block-1" }],
    });
  });
});
