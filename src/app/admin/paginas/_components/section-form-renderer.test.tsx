import { fireEvent, render, screen, within } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import type { FieldSpec } from "./section-field-spec";

const featuredMocks = vi.hoisted(() => ({
  categories: [] as {
    id: string;
    name: { pt: string };
    slug: { pt: string };
  }[],
  isPending: false,
  isError: false,
  products: [] as {
    id: string;
    name: string;
    sku?: string;
    thumbnail_url?: string;
  }[],
  selectedProducts: {} as Record<
    string,
    {
      data?: {
        product: {
          name: { pt: string };
          images: { order: number; image_url: string }[];
        };
      };
      isError?: boolean;
    }
  >,
  refetch: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  getApiProductsAdminId: vi.fn(),
  useGetApiCategoriesAdmin: () => ({
    data: featuredMocks.categories,
    isPending: featuredMocks.isPending,
    isError: featuredMocks.isError,
    refetch: featuredMocks.refetch,
  }),
  useGetApiProducts: () => ({ data: { items: featuredMocks.products } }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueries: ({ queries }: { queries: { queryKey: string[] }[] }) =>
    queries.map(
      ({ queryKey }) => featuredMocks.selectedProducts[queryKey[1] ?? ""] ?? {},
    ),
}));
vi.mock("@/components/ui/combobox", () => {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  );
  return {
    Combobox: ({
      items,
      onValueChange,
      children,
    }: {
      items: { id: string; name: string; sku?: string }[];
      onValueChange: (item: unknown) => void;
      children: React.ReactNode;
    }) => (
      <div>
        {items.map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => onValueChange(item)}
          >
            Adicionar {item.name}
          </button>
        ))}
        {children}
      </div>
    ),
    ComboboxTrigger: ({ render }: { render: React.ReactElement }) => render,
    ComboboxValue: ({
      children,
    }: {
      children: React.ReactNode | (() => React.ReactNode);
    }) => <>{typeof children === "function" ? children() : children}</>,
    ComboboxContent: Wrapper,
    ComboboxInput: ({
      placeholder,
      onChange,
    }: {
      placeholder: string;
      onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
    }) => <input placeholder={placeholder} onChange={onChange} />,
    ComboboxEmpty: Wrapper,
    ComboboxList: ({
      children,
    }: {
      children:
        | React.ReactNode
        | ((
            product: (typeof featuredMocks.products)[number],
          ) => React.ReactNode);
    }) => (
      <div>
        {typeof children === "function"
          ? featuredMocks.products.map((product) => children(product))
          : children}
      </div>
    ),
    ComboboxItem: Wrapper,
  };
});
vi.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({
    checked,
    onCheckedChange,
  }: {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
  }) => (
    <input
      type="checkbox"
      checked={checked}
      aria-label="Exibir aba"
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));

vi.mock("@/app/admin/_components/crud/sortable-list", () => ({
  SortableList: ({
    items,
    renderItem,
    append,
    onReorder,
  }: {
    items: unknown[];
    renderItem: (item: never, handle: React.ReactNode) => React.ReactNode;
    append?: React.ReactNode;
    onReorder?: (items: unknown[]) => void;
  }) => (
    <div
      data-testid="sortable-list"
      data-items={items
        .map((item) =>
          typeof item === "string"
            ? item
            : ((item as { id?: string }).id ?? ""),
        )
        .join(",")}
    >
      {items.map((item, index) => (
        <div key={index}>{renderItem(item as never, <span />)}</div>
      ))}
      {onReorder && (
        <button type="button" onClick={() => onReorder([...items].reverse())}>
          Reordenar
        </button>
      )}
      {append}
    </div>
  ),
}));

vi.mock("./page-icon-field", () => ({
  PageIconField: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
  }) => (
    <label>
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  ),
}));

vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryAssetPicker: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { library_id?: string; file_url?: string };
    onChange: (asset: { library_id: string; file_url: string } | null) => void;
  }) => (
    <div>
      <span>{label}</span>
      <span>{value.library_id ?? "sem biblioteca"}</span>
      <button
        type="button"
        onClick={() =>
          onChange({ library_id: "asset-1", file_url: "/image.webp" })
        }
      >
        Selecionar mídia
      </button>
      <button type="button" onClick={() => onChange(null)}>
        Limpar mídia
      </button>
    </div>
  ),
}));
vi.mock("./social-posts-field", () => ({
  SocialPostsField: ({ label, posts }: { label: string; posts: unknown[] }) => (
    <div>
      {label}: {posts.length}
    </div>
  ),
}));
vi.mock("./faq-items-field", () => ({
  FaqItemsField: ({ field }: { field: { label: string } }) => (
    <div>{field.label} editor</div>
  ),
}));
vi.mock("@/components/editor/block-text/rich-i18n-input", () => ({
  RichI18nInput: ({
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
      <textarea
        value={value.pt ?? ""}
        onChange={(event) => onChange({ ...value, pt: event.target.value })}
      />
    </label>
  ),
}));
vi.mock("@/components/ui/select", () => {
  function SelectContent({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
  }
  function SelectItem({
    value,
    children,
  }: {
    value: string;
    children: React.ReactNode;
  }) {
    return <option value={value}>{children}</option>;
  }
  function Select({
    value,
    onValueChange,
    children,
  }: {
    value: string;
    onValueChange: (value: string | undefined) => void;
    children: React.ReactNode;
  }) {
    const content = React.Children.toArray(children).find(
      (child) => React.isValidElement(child) && child.type === SelectContent,
    );
    return (
      <select
        value={value}
        onChange={(event) => onValueChange(event.target.value || undefined)}
      >
        {React.isValidElement<{ children?: React.ReactNode }>(content)
          ? content.props.children
          : null}
      </select>
    );
  }
  return {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger: () => null,
    SelectValue: () => null,
  };
});

import { SectionFormRenderer } from "./section-form-renderer";

describe("SectionFormRenderer", () => {
  it("shows a loading state and retries category loading errors for featured tabs", () => {
    featuredMocks.isPending = true;
    const props = {
      fields: [
        { kind: "featured-tabs", key: "featured_tabs", label: "Abas" },
      ] as FieldSpec[],
      data: {},
      onChange: vi.fn(),
    };
    const { rerender } = render(<SectionFormRenderer {...props} />);
    expect(screen.getByText("Carregando categorias...")).toBeInTheDocument();

    featuredMocks.isPending = false;
    featuredMocks.isError = true;
    rerender(<SectionFormRenderer {...props} />);
    expect(
      screen.getByText("Não foi possível carregar as categorias."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(featuredMocks.refetch).toHaveBeenCalled();
    featuredMocks.isError = false;
  });

  it("adds implicit category tabs, preserves configured tabs and propagates visibility changes", () => {
    featuredMocks.categories = [
      { id: "audio", name: { pt: "Áudio" }, slug: { pt: "audio" } },
    ];
    const onChange = vi.fn();
    render(
      <SectionFormRenderer
        fields={[
          { kind: "featured-tabs", key: "featured_tabs", label: "Abas" },
        ]}
        data={{
          show_novelties_tab: true,
          featured_tabs: [
            {
              category_id: "audio",
              mode: "recent",
              hidden: false,
              product_ids: [],
            },
            {
              category_id: "deleted",
              mode: "manual",
              hidden: false,
              product_ids: [],
            },
          ],
        }}
        onChange={onChange}
      />,
    );

    expect(screen.getByText("Novidades")).toBeInTheDocument();
    expect(screen.getByText("Áudio")).toBeInTheDocument();
    expect(
      screen.queryByText("Categoria indisponível"),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole("checkbox", { name: "Exibir aba" })[0]!,
    );
    expect(onChange).toHaveBeenCalledWith({
      show_novelties_tab: true,
      featured_tabs: [
        {
          category_id: "novidades",
          mode: "recent",
          hidden: true,
          product_ids: [],
        },
        {
          category_id: "audio",
          mode: "recent",
          hidden: false,
          product_ids: [],
        },
      ],
    });
  });

  it("adds, reorders and removes featured products while keeping their cover association", () => {
    featuredMocks.categories = [
      { id: "audio", name: { pt: "Áudio" }, slug: { pt: "audio" } },
    ];
    featuredMocks.products = [{ id: "p2", name: "Produto novo", sku: "SKU-2" }];
    featuredMocks.selectedProducts = {
      p1: {
        data: {
          product: {
            name: { pt: "Produto atual" },
            images: [{ order: 0, image_url: "/current.webp" }],
          },
        },
      },
      p2: { data: { product: { name: { pt: "Produto novo" }, images: [] } } },
    };
    function Harness() {
      const [data, setData] = React.useState<Record<string, unknown>>({
        featured_tabs: [
          {
            category_id: "audio",
            mode: "manual",
            hidden: false,
            product_ids: ["p1"],
          },
        ],
      });
      return (
        <>
          <SectionFormRenderer
            fields={[
              {
                kind: "featured-tabs",
                key: "featured_tabs",
                label: "Destaques",
              },
            ]}
            data={data}
            onChange={setData}
          />
          <output data-testid="featured-state">
            {JSON.stringify(data.featured_tabs)}
          </output>
        </>
      );
    }
    render(<Harness />);
    expect(screen.getByText("Produto atual")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar Produto novo" }),
    );
    expect(screen.getByTestId("featured-state")).toHaveTextContent(
      '"product_ids":["p1","p2"]',
    );
    const productList = screen
      .getAllByTestId("sortable-list")
      .find((list) => list.dataset.items === "p1,p2");
    fireEvent.click(
      productList!
        .querySelectorAll("button")
        .item(productList!.querySelectorAll("button").length - 1),
    );
    expect(screen.getByTestId("featured-state")).toHaveTextContent(
      '"product_ids":["p2","p1"]',
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Selecionar mídia" })[1]!,
    );
    expect(screen.getByTestId("featured-state")).toHaveTextContent(
      '"covers":[{"product_id":"p1","cover_library_id":"asset-1"}]',
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Limpar mídia" })[1]!,
    );
    expect(screen.getByTestId("featured-state")).not.toHaveTextContent(
      '"covers":[{"product_id":"p1"',
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Selecionar mídia" })[1]!,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Remover Produto atual da seleção" }),
    );
    expect(screen.getByTestId("featured-state")).toHaveTextContent(
      '"product_ids":["p2"]',
    );
    expect(screen.getByTestId("featured-state")).not.toHaveTextContent(
      '"covers":[{"product_id":"p1"',
    );
    fireEvent.click(
      screen.getAllByRole("checkbox", { name: "Exibir aba" })[1]!,
    );
    expect(screen.getByTestId("featured-state")).toHaveTextContent(
      '"hidden":true',
    );
  });

  it("handles unavailable featured products and hides manual controls for recent or hidden tabs", () => {
    featuredMocks.categories = [
      { id: "audio", name: { pt: "Áudio" }, slug: { pt: "audio" } },
    ];
    featuredMocks.selectedProducts = { missing: { isError: true } };

    function Harness() {
      const [data, setData] = React.useState<Record<string, unknown>>({
        featured_tabs: [
          {
            category_id: "audio",
            mode: "manual",
            hidden: false,
            product_ids: ["missing"],
          },
        ],
      });
      return (
        <>
          <SectionFormRenderer
            fields={[
              {
                kind: "featured-tabs",
                key: "featured_tabs",
                label: "Destaques",
              },
            ]}
            data={data}
            onChange={setData}
          />
          <output data-testid="featured-state">
            {JSON.stringify(data.featured_tabs)}
          </output>
        </>
      );
    }

    render(<Harness />);
    expect(screen.getByText("Produto indisponível")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Adicionar produto publicado" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "recent" },
    });
    expect(screen.getByTestId("featured-state")).toHaveTextContent(
      '"mode":"recent"',
    );
    expect(
      screen.queryByRole("button", { name: "Adicionar produto publicado" }),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "manual" },
    });
    expect(
      screen.getByRole("button", { name: "Adicionar produto publicado" }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole("checkbox", { name: "Exibir aba" })[1]!,
    );
    expect(screen.getByTestId("featured-state")).toHaveTextContent(
      '"hidden":true',
    );
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("uses independent locale selectors for translated fields across the section", () => {
    const onChange = vi.fn();
    const fields: FieldSpec[] = [
      { kind: "i18n", key: "title", label: "Título" },
      { kind: "i18n", key: "body", label: "Texto" },
      {
        kind: "text",
        key: "custom_url",
        label: "URL personalizada",
        visibleWhen: { key: "mode", value: "custom" },
      },
    ];

    render(
      <SectionFormRenderer
        fields={fields}
        data={{
          mode: "automatic",
          title: { pt: "Título", en: "Title" },
          body: { pt: "Corpo", en: "Body" },
        }}
        onChange={onChange}
      />,
    );

    expect(screen.getAllByRole("tablist")).toHaveLength(2);
    expect(screen.getAllByRole("tab")).toHaveLength(6);
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    expect(
      screen.queryByRole("textbox", { name: "URL personalizada" }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Título" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    expect(screen.getByRole("textbox", { name: "Título" })).toHaveValue(
      "Title",
    );
    expect(screen.getByRole("textbox", { name: "Texto" })).toHaveValue("Corpo");
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Texto" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    expect(screen.getByRole("textbox", { name: "Texto" })).toHaveValue("Body");
    fireEvent.change(screen.getByRole("textbox", { name: "Título" }), {
      target: { value: "New title" },
    });
    expect(onChange).toHaveBeenCalledWith({
      mode: "automatic",
      title: { pt: "Título", en: "New title" },
      body: { pt: "Corpo", en: "Body" },
    });
  });

  it("collects translations from nested groups and shows visible validation", () => {
    const fields: FieldSpec[] = [
      {
        kind: "group",
        key: "content",
        label: "Conteúdo",
        fields: [
          {
            kind: "i18n",
            key: "video_url",
            label: "Vídeo",
            inputType: "url",
            validate: "video-link",
          },
          { kind: "i18n", key: "caption", label: "Legenda" },
        ],
      },
    ];

    render(
      <SectionFormRenderer
        fields={fields}
        data={{
          content: {
            video_url: {
              pt: "https://youtube.com/watch?v=abc",
              en: "https://example.com/video",
            },
            caption: { pt: "Demonstração", en: "Demo" },
          },
        }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getAllByRole("tab")).toHaveLength(6);
    expect(screen.getByText(/EN:/)).toBeInTheDocument();
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Vídeo" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    expect(screen.getByRole("textbox", { name: "Vídeo" })).toHaveValue(
      "https://example.com/video",
    );
    expect(
      screen.getByText(/Use um link do YouTube ou do Vimeo/),
    ).toBeInTheDocument();
  });

  it("collects localized validation from nested list items and honors field visibility", () => {
    const fields: FieldSpec[] = [
      {
        kind: "group",
        key: "content",
        label: "Conteúdo",
        fields: [{ kind: "i18n", key: "title", label: "Título" }],
      },
      {
        kind: "list",
        key: "items",
        label: "Vídeos",
        addLabel: "Adicionar vídeo",
        itemFields: [
          {
            kind: "i18n",
            key: "url",
            label: "Link do vídeo",
            inputType: "url",
            validate: "video-link",
          },
        ],
      },
      {
        kind: "text",
        key: "custom_url",
        label: "URL personalizada",
        visibleWhen: { key: "mode", value: "custom" },
      },
    ];
    const data = {
      mode: "automatic",
      content: { title: { pt: "Título", en: "Title" } },
      items: [
        {
          url: {
            pt: "",
            en: "https://youtube.com/watch?v=abc",
            es: "https://example.com/video",
          },
        },
      ],
    };
    const { rerender } = render(
      <SectionFormRenderer fields={fields} data={data} onChange={vi.fn()} />,
    );

    expect(screen.getAllByRole("tab")).toHaveLength(6);
    expect(
      screen.getByText(/ES: Use um link do YouTube ou do Vimeo/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "URL personalizada" }),
    ).not.toBeInTheDocument();

    rerender(
      <SectionFormRenderer
        fields={fields}
        data={{ ...data, mode: "custom" }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getAllByRole("textbox")).toHaveLength(3);
  });

  it("edits text fields and adds, edits, and removes string-list items", () => {
    const onChange = vi.fn();
    const fields: FieldSpec[] = [
      { kind: "text", key: "slug", label: "Slug", placeholder: "slug" },
      {
        kind: "stringList",
        key: "tags",
        label: "Tags",
        addLabel: "Adicionar tag",
        placeholder: "Nome da tag",
      },
    ];

    render(
      <SectionFormRenderer
        fields={fields}
        data={{ slug: "inicio", tags: ["institucional"] }}
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("slug"), {
      target: { value: "sobre" },
    });
    expect(onChange).toHaveBeenCalledWith({
      slug: "sobre",
      tags: ["institucional"],
    });

    fireEvent.change(screen.getByPlaceholderText("Nome da tag"), {
      target: { value: "empresa" },
    });
    expect(onChange).toHaveBeenCalledWith({
      slug: "inicio",
      tags: ["empresa"],
    });

    fireEvent.click(screen.getByRole("button", { name: "Adicionar tag" }));
    expect(onChange).toHaveBeenCalledWith({
      slug: "inicio",
      tags: ["institucional", ""],
    });

    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(onChange).toHaveBeenCalledWith({ slug: "inicio", tags: [] });
  });

  it("adds, edits, removes, and titles nested list entries", () => {
    const onChange = vi.fn();
    const fields: FieldSpec[] = [
      {
        kind: "list",
        key: "items",
        label: "Itens",
        addLabel: "Adicionar item",
        itemTitleKey: "title",
        itemFields: [
          { kind: "text", key: "title", label: "Título" },
          { kind: "text", key: "url", label: "URL" },
        ],
      },
    ];

    render(
      <SectionFormRenderer
        fields={fields}
        data={{ items: [{ id: "first", title: "<b>Primeiro</b>", url: "/a" }] }}
        onChange={onChange}
      />,
    );

    expect(screen.getByText("Primeiro")).toBeInTheDocument();
    fireEvent.change(screen.getAllByRole("textbox")[1], {
      target: { value: "/atualizado" },
    });
    expect(onChange).toHaveBeenCalledWith({
      items: [{ id: "first", title: "<b>Primeiro</b>", url: "/atualizado" }],
    });

    fireEvent.click(screen.getByRole("button", { name: "Adicionar item" }));
    expect(onChange).toHaveBeenLastCalledWith({
      items: [
        { id: "first", title: "<b>Primeiro</b>", url: "/a" },
        expect.objectContaining({ id: expect.any(String) }),
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(onChange).toHaveBeenLastCalledWith({ items: [] });
  });

  it("keeps string-list values in the reordered order", () => {
    const onChange = vi.fn();
    render(
      <SectionFormRenderer
        fields={[
          {
            kind: "stringList",
            key: "links",
            label: "Links",
            addLabel: "Adicionar link",
          },
        ]}
        data={{ links: ["primeiro", "segundo"] }}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Reordenar" }));
    expect(onChange).toHaveBeenCalledWith({ links: ["segundo", "primeiro"] });
  });

  it("normalizes malformed scalar lists and reorders nested items with fallback titles", () => {
    const onChange = vi.fn();
    render(
      <SectionFormRenderer
        fields={[
          {
            kind: "stringList",
            key: "empty",
            label: "Vazio",
            addLabel: "Adicionar valor",
          },
          {
            kind: "list",
            key: "entries",
            label: "Entradas",
            addLabel: "Adicionar entrada",
            itemFields: [{ kind: "text", key: "code", label: "Código" }],
          },
          { kind: "i18n", key: "legacy", label: "Tradução antiga" },
        ]}
        data={{
          empty: ["texto", 42],
          entries: [{ code: "A" }, { code: "B" }],
          legacy: ["malformed"],
        }}
        onChange={onChange}
      />,
    );

    expect(screen.getAllByRole("textbox")[0]).toHaveValue("texto");
    expect(screen.getAllByText("Item 1")).toHaveLength(1);
    expect(screen.getAllByText("Item 2")).toHaveLength(1);
    expect(
      screen.getByRole("textbox", { name: "Tradução antiga" }),
    ).toHaveValue("");

    const reorderButtons = screen.getAllByRole("button", { name: "Reordenar" });
    fireEvent.click(reorderButtons[1] as HTMLButtonElement);
    expect(onChange).toHaveBeenLastCalledWith({
      empty: ["texto", 42],
      entries: [{ code: "B" }, { code: "A" }],
      legacy: ["malformed"],
    });
  });

  it("keeps malformed grouped and list values editable without exposing hidden translations", () => {
    render(
      <SectionFormRenderer
        fields={[
          {
            kind: "group",
            key: "content",
            label: "Conteúdo",
            fields: [{ kind: "text", key: "title", label: "Título" }],
          },
          {
            kind: "list",
            key: "items",
            label: "Itens",
            addLabel: "Adicionar item",
            itemTitleKey: "title",
            itemFields: [
              { kind: "text", key: "title", label: "Título do item" },
            ],
          },
          {
            kind: "i18n",
            key: "custom_title",
            label: "Título personalizado",
            visibleWhen: { key: "mode", value: "custom" },
          },
        ]}
        data={{ content: [], items: ["valor legado"], mode: "automatic" }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getAllByRole("textbox")[0]).toHaveValue("");
    expect(screen.getByText("Item 1")).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Título personalizado" }),
    ).not.toBeInTheDocument();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
  });

  it("saves and clears media references while editing an icon", () => {
    const onChange = vi.fn();
    render(
      <SectionFormRenderer
        fields={[
          { kind: "asset", key: "image_url", label: "Imagem" },
          { kind: "icon", key: "icon", label: "Ícone" },
        ]}
        data={{
          image_url: "/old.webp",
          image_library_id: "old-asset",
          icon: "",
        }}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Selecionar mídia" }));
    expect(onChange).toHaveBeenCalledWith({
      image_url: "/image.webp",
      image_library_id: "asset-1",
      icon: "",
    });
    fireEvent.click(screen.getByRole("button", { name: "Limpar mídia" }));
    expect(onChange).toHaveBeenLastCalledWith({ icon: "" });

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "star" },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      image_url: "/old.webp",
      image_library_id: "old-asset",
      icon: "star",
    });
  });

  it("renders rich translations, selects, and delegated FAQ fields", () => {
    const onChange = vi.fn();
    render(
      <SectionFormRenderer
        fields={[
          { kind: "i18n", key: "headline", label: "Chamada", rich: "title" },
          {
            kind: "select",
            key: "alignment",
            label: "Alinhamento",
            options: [
              { value: "left", label: "Esquerda" },
              { value: "right", label: "Direita" },
            ],
          },
          {
            kind: "faq-items",
            key: "items",
            label: "Perguntas",
            addLabel: "Adicionar",
            itemFields: [],
          },
        ]}
        data={{ headline: "Texto antigo", alignment: "left", items: [] }}
        onChange={onChange}
      />,
    );

    expect(screen.getByText("Perguntas editor")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Chamada" }), {
      target: { value: "Nova chamada" },
    });
    expect(onChange).toHaveBeenCalledWith({
      headline: { pt: "Nova chamada" },
      alignment: "left",
      items: [],
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "right" },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      headline: "Texto antigo",
      alignment: "right",
      items: [],
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "" },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      headline: "Texto antigo",
      alignment: "",
      items: [],
    });
  });

  it("keeps URL asset references under the shared library ID key", () => {
    const onChange = vi.fn();
    render(
      <SectionFormRenderer
        fields={[{ kind: "asset", key: "url", label: "Imagem de fundo" }]}
        data={{ url: "/legacy.webp", library_id: "legacy" }}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Selecionar mídia" }));
    expect(onChange).toHaveBeenCalledWith({
      url: "/image.webp",
      library_id: "asset-1",
    });
    fireEvent.click(screen.getByRole("button", { name: "Limpar mídia" }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });

  it("enforces the five-product limit and exposes its tooltip to keyboard focus", async () => {
    featuredMocks.categories = [
      { id: "audio", name: { pt: "Áudio" }, slug: { pt: "audio" } },
    ];
    featuredMocks.products = [{ id: "p6", name: "Sexto produto" }];
    featuredMocks.selectedProducts = Object.fromEntries(
      ["p1", "p2", "p3", "p4", "p5"].map((id) => [
        id,
        { data: { product: { name: { pt: id }, images: [] } } },
      ]),
    );

    render(
      <SectionFormRenderer
        fields={[{ kind: "featured-tabs", key: "tabs", label: "Destaques" }]}
        data={{
          tabs: [
            {
              category_id: "audio",
              mode: "manual",
              hidden: false,
              product_ids: ["p1", "p2", "p3", "p4", "p5"],
            },
          ],
        }}
        onChange={vi.fn()}
      />,
    );

    const addButton = screen.getByRole("button", {
      name: "Adicionar produto publicado",
    });
    expect(addButton).toHaveAttribute("aria-disabled", "true");
    expect(addButton).not.toBeDisabled();
    addButton.focus();
    expect(document.activeElement).toBe(addButton);
    expect(
      await screen.findByText("Você atingiu o limite de 5 produtos nesta aba."),
    ).toBeVisible();
  });

  it("adds and removes manual products while retaining only their selected covers", () => {
    featuredMocks.categories = [
      { id: "audio", name: { pt: "Áudio" }, slug: { pt: "audio" } },
    ];
    featuredMocks.products = [{ id: "available", name: "Novo produto" }];
    featuredMocks.selectedProducts = {
      unavailable: { isError: true },
      selected: {
        data: {
          product: {
            name: { pt: "Produto selecionado" },
            images: [{ order: 1, image_url: "/fallback.webp" }],
          },
        },
      },
    };
    const onChange = vi.fn();

    render(
      <SectionFormRenderer
        fields={[{ kind: "featured-tabs", key: "tabs", label: "Destaques" }]}
        data={{
          tabs: [
            {
              category_id: "audio",
              mode: "manual",
              hidden: false,
              product_ids: ["unavailable", "selected"],
              covers: [
                { product_id: "unavailable", cover_library_id: "old-cover" },
                { product_id: "selected", cover_library_id: "selected-cover" },
              ],
            },
          ],
        }}
        onChange={onChange}
      />,
    );

    expect(screen.getByText("Produto indisponível")).toBeInTheDocument();
    expect(screen.getByText("Produto selecionado")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Adicionar Novo produto" }),
    );
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tabs: expect.arrayContaining([
          expect.objectContaining({
            category_id: "audio",
            mode: "manual",
            hidden: false,
            product_ids: ["unavailable", "selected", "available"],
            covers: [
              { product_id: "unavailable", cover_library_id: "old-cover" },
              { product_id: "selected", cover_library_id: "selected-cover" },
            ],
          }),
        ]),
      }),
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remover Produto indisponível da seleção",
      }),
    );
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tabs: expect.arrayContaining([
          expect.objectContaining({
            category_id: "audio",
            mode: "manual",
            hidden: false,
            product_ids: ["selected"],
            covers: [
              { product_id: "selected", cover_library_id: "selected-cover" },
            ],
          }),
        ]),
      }),
    );
  });

  it("adds and clears a selected product cover using its available thumbnail", () => {
    featuredMocks.categories = [
      { id: "audio", name: { pt: "Áudio" }, slug: { pt: "audio" } },
    ];
    featuredMocks.products = [
      {
        id: "available",
        name: "Produto disponível",
        sku: "SKU-1",
        thumbnail_url: "/available.webp",
      },
    ];
    featuredMocks.selectedProducts = {
      selected: {
        data: {
          product: {
            name: { pt: "Produto selecionado" },
            images: [{ order: 1, image_url: "/fallback.webp" }],
          },
        },
      },
    };
    const onChange = vi.fn();

    const { container } = render(
      <SectionFormRenderer
        fields={[{ kind: "featured-tabs", key: "tabs", label: "Destaques" }]}
        data={{
          tabs: [
            {
              category_id: "audio",
              mode: "manual",
              hidden: false,
              product_ids: ["selected"],
              covers: [
                { product_id: "selected", cover_library_id: "old-cover" },
              ],
            },
          ],
        }}
        onChange={onChange}
      />,
    );

    expect(
      container.querySelector('img[src="/fallback.webp"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('img[src="/available.webp"]'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Selecionar mídia" }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tabs: expect.arrayContaining([
          expect.objectContaining({
            category_id: "audio",
            covers: [{ product_id: "selected", cover_library_id: "asset-1" }],
          }),
        ]),
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Limpar mídia" }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        tabs: expect.arrayContaining([
          expect.objectContaining({ category_id: "audio", covers: [] }),
        ]),
      }),
    );
  });
});
