import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GeneralEditor } from "./general-editor";
import { initWizardState } from "./wizard-store";

vi.mock("@/components/ui/combobox", () => ({
  Combobox: ({
    children,
    items,
    onValueChange,
  }: {
    children: React.ReactNode;
    items: { id: string; name: string }[];
    onValueChange: (item: { id: string; name: string } | null) => void;
  }) => (
    <div>
      {items.map((item) => (
        <button type="button" key={item.id} onClick={() => onValueChange(item)}>
          {item.name}
        </button>
      ))}
      {children}
    </div>
  ),
  ComboboxContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ComboboxEmpty: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ComboboxInput: ({
    placeholder,
    disabled,
  }: {
    placeholder?: string;
    disabled?: boolean;
  }) => (
    <input
      aria-label={placeholder}
      placeholder={placeholder}
      disabled={disabled}
    />
  ),
  ComboboxItem: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ComboboxList: () => null,
}));
vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));
vi.mock("@/app/admin/_components/crud/image-guidance", () => ({
  ImageGuidance: () => <p>Orientação da imagem</p>,
}));
vi.mock("./image-gallery", () => ({
  ImageGallery: () => <div>Galeria de imagens</div>,
}));

describe("GeneralEditor localization and UX", () => {
  it("uses one locale selector for product name and description while preserving translations", () => {
    const dispatch = vi.fn();
    const onClearError = vi.fn();
    const state = {
      ...initWizardState("create"),
      name: { pt: "Produto", en: "Product" },
      description: { pt: "Descrição", en: "Description" },
    };
    render(
      <GeneralEditor
        state={state}
        dispatch={dispatch}
        categories={[{ id: "c1", name: "Categoria" }]}
        lines={[
          { id: "l1", name: "Linha", category_id: "c1" },
          { id: "l2", name: "Outra", category_id: "c2" },
        ]}
        onClearError={onClearError}
        errors={{ "name.en": "Obrigatório" }}
      />,
    );

    expect(
      screen.getByRole("tablist", { name: "Idioma do conteúdo" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    expect(screen.getByPlaceholderText("Ex: ST-4000EQ")).toHaveValue("Produto");
    expect(screen.getByPlaceholderText("Descrição do produto...")).toHaveValue(
      "Descrição",
    );
    expect(screen.getByText("Orientação da imagem")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /EN/ }));
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    expect(screen.getByPlaceholderText("Ex: ST-4000EQ")).toHaveValue("Product");
    expect(screen.getByPlaceholderText("Descrição do produto...")).toHaveValue(
      "Description",
    );
    fireEvent.change(screen.getByPlaceholderText("Ex: ST-4000EQ"), {
      target: { value: "Amplifier" },
    });
    expect(onClearError).toHaveBeenCalledWith("name");
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { name: { pt: "Produto", en: "Amplifier" } },
    });
  });

  it("filters line choices to the selected category and shows field errors", () => {
    const state = {
      ...initWizardState("edit"),
      category_id: "c1",
      line_id: "l1",
    };
    render(
      <GeneralEditor
        state={state}
        dispatch={vi.fn()}
        categories={[{ id: "c1", name: "Categoria" }]}
        lines={[
          { id: "l1", name: "Linha A", category_id: "c1" },
          { id: "l2", name: "Linha B", category_id: "c2" },
        ]}
        errors={{
          slug: "Path inválido",
          category_id: "Selecione uma categoria",
        }}
      />,
    );
    expect(screen.getByText("Path inválido")).toBeInTheDocument();
    expect(screen.getByText("Selecione uma categoria")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Selecione uma linha")).toBeEnabled();
    expect(screen.queryByText("Linha B")).not.toBeInTheDocument();
  });

  it("updates scalar fields and clears category errors when an entity is selected", () => {
    const dispatch = vi.fn();
    const onClearError = vi.fn();
    const state = initWizardState("create");
    const { rerender } = render(
      <GeneralEditor
        state={state}
        dispatch={dispatch}
        categories={[
          { id: "c1", name: "Categoria A" },
          { id: "c2", name: "Categoria B" },
        ]}
        lines={[{ id: "l2", name: "Linha B", category_id: "c2" }]}
        onClearError={onClearError}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Ex: 7891234567890"), {
      target: { value: "123456" },
    });
    fireEvent.change(screen.getByPlaceholderText("st-4000eq"), {
      target: { value: "amp-123" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("https://apps.apple.com/..."),
      { target: { value: "https://apps.example.test/app" } },
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { sku: "123456" },
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { slug: "amp-123" },
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { app_store_url: "https://apps.example.test/app" },
    });
    expect(onClearError).toHaveBeenCalledWith("sku");
    expect(onClearError).toHaveBeenCalledWith("slug");

    fireEvent.click(screen.getByRole("button", { name: "Categoria B" }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { category_id: "c2" },
    });
    expect(onClearError).toHaveBeenCalledWith("category_id");
    rerender(
      <GeneralEditor
        state={{ ...state, category_id: "c2" }}
        dispatch={dispatch}
        categories={[
          { id: "c1", name: "Categoria A" },
          { id: "c2", name: "Categoria B" },
        ]}
        lines={[{ id: "l2", name: "Linha B", category_id: "c2" }]}
        onClearError={onClearError}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Linha B" }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { line_id: "l2" },
    });
    expect(onClearError).toHaveBeenCalledWith("line_id");
  });
});
