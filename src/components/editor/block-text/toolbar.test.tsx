import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => {
  const command = () => Object.assign(vi.fn(), { canExec: vi.fn(() => true) });
  return {
    editor: {
      nodes: {
        heading: {
          isActive: vi.fn(
            (options?: { level: number }) => options?.level === 3,
          ),
        },
        paragraph: { isActive: vi.fn(() => false) },
        list: { isActive: vi.fn(() => false) },
      },
      marks: {
        bold: { isActive: vi.fn(() => true) },
        semibold: { isActive: vi.fn(() => false) },
        italic: { isActive: vi.fn(() => false) },
        underline: { isActive: vi.fn(() => false) },
        link: { isActive: vi.fn(() => false) },
        brandColor: { isActive: vi.fn(() => false) },
      },
      commands: {
        undo: command(),
        redo: command(),
        setParagraph: command(),
        setHeading: command(),
        toggleBold: command(),
        toggleSemibold: command(),
        toggleItalic: command(),
        toggleUnderline: command(),
        toggleList: command(),
        addLink: command(),
        removeLink: vi.fn(),
        removeBrandColor: vi.fn(),
        setBrandColor: vi.fn(),
      },
    },
  };
});

vi.mock("prosekit/react", () => ({
  useEditorDerivedValue: (selector: (editor: typeof state.editor) => unknown) =>
    selector(state.editor),
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: React.PropsWithChildren<{
    value: string;
    onValueChange: (value: string) => void;
  }>) => (
    <select
      aria-label="Editor select"
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
    >
      {children}
    </select>
  ),
  SelectContent: ({ children }: React.PropsWithChildren) => <>{children}</>,
  SelectItem: ({
    value,
    children,
  }: React.PropsWithChildren<{ value: string }>) => (
    <option value={value}>
      {typeof children === "string" ? children : value}
    </option>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

import { BlockTextToolbar } from "./toolbar";

describe("BlockTextToolbar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "prompt",
      vi.fn(() => "https://stetsom.com.br"),
    );
  });

  it("renders full formatting controls with active state and executes text commands", () => {
    render(<BlockTextToolbar variant="full" />);
    expect(
      screen.getByRole("button", { name: "Negrito (Ctrl+B)" }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    fireEvent.click(screen.getByRole("button", { name: "Lista" }));
    fireEvent.click(screen.getByRole("button", { name: "Lista numerada" }));
    fireEvent.change(screen.getAllByRole("combobox")[0]!, {
      target: { value: "h4" },
    });
    expect(state.editor.commands.undo).toHaveBeenCalled();
    expect(state.editor.commands.toggleList).toHaveBeenCalledWith({
      kind: "bullet",
    });
    expect(state.editor.commands.toggleList).toHaveBeenCalledWith({
      kind: "ordered",
    });
    expect(state.editor.commands.setHeading).toHaveBeenCalledWith({ level: 4 });
    fireEvent.change(screen.getAllByRole("combobox")[1]!, {
      target: { value: "brand" },
    });
    expect(state.editor.commands.setBrandColor).toHaveBeenCalledWith("brand");
    fireEvent.change(screen.getAllByRole("combobox")[1]!, {
      target: { value: "default" },
    });
    expect(state.editor.commands.removeBrandColor).toHaveBeenCalled();
  });

  it("keeps title variant concise and adds or removes links safely", () => {
    const { rerender } = render(<BlockTextToolbar variant="title" />);
    expect(
      screen.queryByRole("button", { name: "Lista" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Link" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Parágrafo" }),
    ).not.toBeInTheDocument();

    rerender(<BlockTextToolbar variant="full" />);
    fireEvent.click(screen.getByRole("button", { name: "Link" }));
    expect(window.prompt).toHaveBeenCalledWith("URL do link:");
    expect(state.editor.commands.addLink).toHaveBeenCalledWith({
      href: "https://stetsom.com.br",
    });
    state.editor.marks.link.isActive.mockReturnValue(true);
    rerender(<BlockTextToolbar variant="description" />);
    fireEvent.click(screen.getByRole("button", { name: "Link" }));
    expect(state.editor.commands.removeLink).toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Parágrafo" }),
    ).not.toBeInTheDocument();
  });
});
