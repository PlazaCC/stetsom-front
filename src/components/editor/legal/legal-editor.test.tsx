import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LegalEditor } from "./legal-editor";

const mocks = vi.hoisted(() => ({
  createEditor: vi.fn(),
  editor: {
    state: {
      selection: { from: 2, to: 5 },
      tr: {
        replaceRangeWith: vi.fn(() => ({ transaction: { from: 2, to: 5 } })),
      },
    },
    schema: {
      marks: { link: { create: vi.fn((attrs) => ({ attrs })) } },
      text: vi.fn((value, marks) => ({ value, marks })),
    },
    view: { dispatch: vi.fn() },
    focus: vi.fn(),
    getDocHTML: vi.fn(() => "<p>Conteúdo atualizado</p>"),
    mount: vi.fn(),
  },
  onDocumentChange: undefined as (() => void) | undefined,
}));

vi.mock("prosekit/core", () => ({ createEditor: mocks.createEditor }));
vi.mock("prosekit/react", () => ({
  ProseKit: ({ children }: React.PropsWithChildren) => <>{children}</>,
  useEditor: () => mocks.editor,
  useDocChange: (callback: () => void) => {
    mocks.onDocumentChange = callback;
  },
}));
vi.mock("./extension", () => ({
  defineLegalExtension: (placeholder: string) => ({ placeholder }),
}));
vi.mock("./toolbar", () => ({
  LegalToolbar: ({ onInsertDocument }: { onInsertDocument: () => void }) => (
    <button type="button" onClick={onInsertDocument}>
      Inserir documento
    </button>
  ),
}));
vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryPickerModal: ({
    onPick,
    onClose,
  }: {
    onPick: (asset: { file_url: string; library_id: string }) => void;
    onClose: () => void;
  }) => (
    <div role="dialog">
      <button
        type="button"
        onClick={() =>
          onPick({ file_url: "/docs/manual.pdf", library_id: "asset-1" })
        }
      >
        Selecionar manual
      </button>
      <button type="button" onClick={onClose}>
        Cancelar seleção
      </button>
    </div>
  ),
}));

describe("LegalEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.onDocumentChange = undefined;
    mocks.createEditor.mockReturnValue(mocks.editor);
  });

  it("inserts a selected document as a safe linked filename and reports document changes", () => {
    const onChange = vi.fn();
    render(
      <LegalEditor
        initialHTML="<p>Termos atuais</p>"
        placeholder="Conteúdo legal"
        onChange={onChange}
      />,
    );
    expect(mocks.createEditor).toHaveBeenCalledWith(
      expect.objectContaining({ defaultContent: "<p>Termos atuais</p>" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Inserir documento" }));
    fireEvent.click(screen.getByRole("button", { name: "Selecionar manual" }));

    expect(mocks.editor.schema.marks.link.create).toHaveBeenCalledWith({
      href: "/docs/manual.pdf",
      target: "_blank",
      rel: "noopener noreferrer",
      libraryId: "asset-1",
    });
    expect(mocks.editor.schema.text).toHaveBeenCalledWith("manual.pdf", [
      expect.objectContaining({
        attrs: expect.objectContaining({ libraryId: "asset-1" }),
      }),
    ]);
    expect(mocks.editor.view.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        transaction: expect.objectContaining({ from: 2, to: 5 }),
      }),
    );
    expect(mocks.editor.focus).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    mocks.onDocumentChange?.();
    expect(onChange).toHaveBeenCalledWith("<p>Conteúdo atualizado</p>");
  });

  it("closes the document picker when selection is cancelled", () => {
    render(<LegalEditor />);
    fireEvent.click(screen.getByRole("button", { name: "Inserir documento" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
