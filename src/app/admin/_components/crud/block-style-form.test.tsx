import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryAssetPicker: ({
    value,
    onChange,
  }: {
    value: { library_id?: string } | null;
    onChange: (value: { library_id: string; file_url: string }) => void;
  }) => (
    <div>
      <span>{value?.library_id ?? "Sem imagem"}</span>
      <button
        type="button"
        onClick={() =>
          onChange({ library_id: "asset-1", file_url: "/hero.webp" })
        }
      >
        Escolher imagem
      </button>
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-input", () => ({
  AdminInput: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
  AdminLabel: (props: React.LabelHTMLAttributes<HTMLLabelElement>) => (
    <label {...props} />
  ),
  AdminTextarea: (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
    <textarea {...props} />
  ),
}));

import { BlockStyleForm } from "./block-style-form";

describe("BlockStyleForm", () => {
  it("updates layout, color, image references, and scoped BEM rule snippets", () => {
    const onChange = vi.fn();
    render(<BlockStyleForm blockType="TEXT" data={{}} onChange={onChange} />);

    fireEvent.click(screen.getByLabelText("Preencher a tela toda"));
    expect(onChange).toHaveBeenLastCalledWith({
      style: { fullWidth: true },
    });

    fireEvent.change(screen.getByLabelText("Selecionar cor de fundo"), {
      target: { value: "#123456" },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      style: { backgroundColor: "#123456" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Escolher imagem" }));
    expect(onChange).toHaveBeenLastCalledWith({
      style: { backgroundImage: "asset-1", backgroundImageUrl: "/hero.webp" },
    });

    fireEvent.click(screen.getByRole("button", { name: ".blockText__title" }));
    expect(onChange).toHaveBeenLastCalledWith({
      style: {
        customCss: ".blockText__title {\n  \n}",
      },
    });
  });

  it("keeps unknown block types free of generated CSS suggestions", () => {
    render(
      <BlockStyleForm
        blockType="CUSTOM"
        data={{ style: { customId: "hero" } }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Identificador (opcional)")).toHaveValue(
      "hero",
    );
    expect(
      screen.queryByRole("button", { name: /^\./ }),
    ).not.toBeInTheDocument();
  });
});
