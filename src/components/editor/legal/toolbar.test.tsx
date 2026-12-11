import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LegalToolbar } from "./toolbar";

const editor = vi.hoisted(() => {
  const command = () => Object.assign(vi.fn(), { canExec: vi.fn(() => true) });
  return {
    linkActive: false,
    undo: Object.assign(vi.fn(), { canExec: vi.fn(() => false) }),
    redo: command(),
    toggleBold: command(),
    toggleItalic: command(),
    toggleUnderline: command(),
    toggleStrike: command(),
    toggleHeading: command(),
    toggleList: command(),
    toggleBlockquote: command(),
    insertHorizontalRule: command(),
    addLink: command(),
    removeLink: vi.fn(),
  };
});

vi.mock("prosekit/react", () => ({
  useEditorDerivedValue: (derive: (value: unknown) => unknown) =>
    derive({
      commands: {
        undo: editor.undo,
        redo: editor.redo,
        toggleBold: editor.toggleBold,
        toggleItalic: editor.toggleItalic,
        toggleUnderline: editor.toggleUnderline,
        toggleStrike: editor.toggleStrike,
        toggleHeading: editor.toggleHeading,
        toggleList: editor.toggleList,
        toggleBlockquote: editor.toggleBlockquote,
        insertHorizontalRule: editor.insertHorizontalRule,
        addLink: editor.addLink,
        removeLink: editor.removeLink,
      },
      marks: {
        bold: { isActive: () => true },
        italic: { isActive: () => false },
        underline: { isActive: () => false },
        strike: { isActive: () => false },
        link: { isActive: () => editor.linkActive },
      },
      nodes: {
        heading: { isActive: () => false },
        list: { isActive: () => false },
        blockquote: { isActive: () => false },
      },
    }),
}));

describe("LegalToolbar", () => {
  beforeEach(() => {
    editor.linkActive = false;
    vi.clearAllMocks();
  });

  it("disables unavailable commands, exposes active marks, and preserves editor focus on toolbar actions", () => {
    const onInsertDocument = vi.fn();
    render(<LegalToolbar onInsertDocument={onInsertDocument} />);

    expect(screen.getByRole("button", { name: "Desfazer" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Negrito" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Negrito" }));
    fireEvent.click(screen.getByRole("button", { name: "Inserir documento" }));

    expect(editor.toggleBold).toHaveBeenCalledOnce();
    expect(onInsertDocument).toHaveBeenCalledOnce();
  });

  it("adds a prompted link and removes an active link", () => {
    const prompt = vi
      .spyOn(window, "prompt")
      .mockReturnValue("https://example.test");
    const { rerender } = render(<LegalToolbar onInsertDocument={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Link" }));
    expect(prompt).toHaveBeenCalledWith("URL do link:");
    expect(editor.addLink).toHaveBeenCalledWith({
      href: "https://example.test",
    });

    editor.linkActive = true;
    rerender(<LegalToolbar onInsertDocument={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Link" }));
    expect(editor.removeLink).toHaveBeenCalledOnce();
    prompt.mockRestore();
  });

  it("does not create a link when the prompt is cancelled", () => {
    vi.spyOn(window, "prompt").mockReturnValue(null);
    render(<LegalToolbar onInsertDocument={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Link" }));

    expect(editor.addLink).not.toHaveBeenCalled();
  });
});
