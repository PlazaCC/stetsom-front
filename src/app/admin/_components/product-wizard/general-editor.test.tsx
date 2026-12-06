import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GeneralEditor } from "./general-editor";
import { initWizardState, type WizardState } from "./wizard-store";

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
vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    disabled,
    onCheckedChange,
    "aria-label": label,
  }: {
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      aria-label={label}
      role="switch"
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));
vi.mock("./image-gallery", () => ({
  ImageGallery: () => <div>Galeria de imagens</div>,
}));

describe("GeneralEditor localization and UX", () => {
  it("uses independent locale selectors for product name and description", () => {
    const dispatch = vi.fn();
    const onClearError = vi.fn();
    const state: WizardState = {
      ...initWizardState("create"),
      available_locales: ["pt", "en"],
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
      screen.getByRole("tablist", { name: "Idioma de Nome do produto" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tablist", { name: "Idioma de Descrição" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(screen.getAllByRole("tablist")).toHaveLength(2);
    expect(screen.getByPlaceholderText("Ex: ST-4000EQ")).toHaveValue("Produto");
    expect(screen.getByPlaceholderText("Descrição do produto...")).toHaveValue(
      "Descrição",
    );
    expect(screen.getByText("Orientação da imagem")).toBeInTheDocument();

    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Nome do produto" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    expect(screen.getByPlaceholderText("Ex: ST-4000EQ")).toHaveValue("Product");
    expect(screen.getByPlaceholderText("Descrição do produto...")).toHaveValue(
      "Descrição",
    );
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Descrição" }),
      ).getByRole("tab", { name: /EN/ }),
    );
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

  it("puts locale availability first and shows fields only for enabled locales", () => {
    const dispatch = vi.fn();
    const state = {
      ...initWizardState("create"),
      available_locales: ["pt"] as ("pt" | "en" | "es")[],
      name: { pt: "Produto", en: "Product" },
      description: { pt: "Descrição", en: "Description" },
    };
    const props = {
      state,
      dispatch,
      categories: [],
      lines: [],
    };
    const { rerender } = render(<GeneralEditor {...props} />);

    expect(screen.getAllByRole("tab")).toHaveLength(2);
    fireEvent.click(
      screen.getByRole("switch", { name: "Disponível em Inglês" }),
    );
    expect(dispatch).toHaveBeenCalledWith({
      type: "patch_info",
      patch: { available_locales: ["pt", "en"] },
    });

    rerender(
      <GeneralEditor
        {...props}
        state={{ ...state, available_locales: ["pt", "en"] }}
      />,
    );
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(
      screen.queryByRole("switch", { name: "Disponível em Espanhol" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "PT",
      "EN",
      "PT",
      "EN",
    ]);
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
