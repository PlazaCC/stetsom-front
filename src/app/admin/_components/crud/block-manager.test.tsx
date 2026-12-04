import { fireEvent, render, screen } from "@testing-library/react";
import { FileText } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BlockManager,
  type BlockRegistry,
  type DraftBlock,
} from "./block-manager";

vi.mock("./sortable-list", () => ({
  SortableList: ({
    items,
    renderItem,
    append,
  }: {
    items: DraftBlock[];
    renderItem: (
      item: DraftBlock,
      handle: React.ReactNode,
      controls: { moveDown: () => void },
    ) => React.ReactNode;
    append: React.ReactNode;
  }) => (
    <div>
      {items.map((item) => (
        <div key={item.id}>
          {renderItem(item, null, { moveDown: () => undefined })}
        </div>
      ))}
      {append}
    </div>
  ),
}));

vi.mock("./block-style-form", () => ({
  BlockStyleForm: ({
    onChange,
  }: {
    onChange: (data: Record<string, unknown>) => void;
  }) => (
    <button type="button" onClick={() => onChange({ style: "wide" })}>
      Salvar estilo
    </button>
  ),
}));

const registry: BlockRegistry = {
  hero: {
    label: "Hero",
    description: "Destaque principal",
    icon: FileText,
    defaultData: { title: "Novo título" },
    Form: ({
      data,
      onChange,
    }: {
      data: Record<string, unknown>;
      onChange: (data: Record<string, unknown>) => void;
    }) => (
      <button
        type="button"
        onClick={() => onChange({ ...data, title: "Atualizado" })}
      >
        Atualizar conteúdo
      </button>
    ),
  },
  reference: {
    label: "Referência",
    description: "Interno",
    icon: FileText,
    defaultData: {},
    hideFromMenu: true,
    Form: () => null,
  },
};

afterEach(() => vi.unstubAllGlobals());

describe("BlockManager", () => {
  it("shows the empty state and only offers blocks available to editors", () => {
    render(<BlockManager registry={registry} value={[]} onChange={vi.fn()} />);
    expect(screen.getByText("Nenhum bloco adicionado.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));
    const dialog = screen.getByRole("dialog", { name: "Selecionar tipo" });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveClass("relative", "z-10");
    expect(
      screen.getByRole("button", { name: "Fechar seleção de bloco" }),
    ).toHaveClass("z-0");
    expect(
      screen.getByRole("button", { name: /Hero Destaque principal/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Referência/ }),
    ).not.toBeInTheDocument();
  });

  it("inserts at the requested index, selects the new block and updates its content and style", () => {
    vi.stubGlobal("crypto", { randomUUID: () => "new-block" });
    const existing: DraftBlock = {
      id: "existing",
      type: "hero",
      data: {},
      order: 0,
    };
    const onChange = vi.fn();
    const onSelectChange = vi.fn();
    render(
      <BlockManager
        registry={registry}
        value={[existing]}
        onChange={onChange}
        selectedId={null}
        onSelectChange={onSelectChange}
        insertIndex={0}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Hero Destaque principal/ }),
    );
    expect(onChange).toHaveBeenCalledWith([
      {
        id: "new-block",
        type: "hero",
        data: { title: "Novo título" },
        order: 0,
      },
      { ...existing, order: 1 },
    ]);
    expect(onSelectChange).toHaveBeenCalledWith("new-block");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("routes content and style edits through the block change callback", () => {
    const block: DraftBlock = {
      id: "edit",
      type: "hero",
      data: { title: "Antes" },
      order: 0,
    };
    const onChange = vi.fn();
    render(
      <BlockManager registry={registry} value={[block]} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Atualizar conteúdo" }));
    expect(onChange).toHaveBeenLastCalledWith([
      { ...block, data: { title: "Atualizado" } },
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Estilização" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar estilo" }));
    expect(onChange).toHaveBeenLastCalledWith([
      { ...block, data: { style: "wide" } },
    ]);
  });

  it("removes the selected block and selects the remaining first block", () => {
    const first: DraftBlock = { id: "first", type: "hero", data: {}, order: 0 };
    const selected: DraftBlock = {
      id: "selected",
      type: "hero",
      data: {},
      order: 1,
    };
    const onChange = vi.fn();
    const onSelectChange = vi.fn();
    render(
      <BlockManager
        registry={registry}
        value={[first, selected]}
        onChange={onChange}
        selectedId="selected"
        onSelectChange={onSelectChange}
      />,
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Remover Hero" })[1]!,
    );
    expect(onChange).toHaveBeenCalledWith([{ ...first, order: 0 }]);
    expect(onSelectChange).toHaveBeenCalledWith("first");
  });
});
