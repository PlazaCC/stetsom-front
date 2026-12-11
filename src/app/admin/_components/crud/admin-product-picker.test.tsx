import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  products: {
    items: [
      {
        id: "product-1",
        name: "Amplificador 900",
        sku: "ST-900",
        category: "Amplificadores",
        line: "Série 9",
        thumbnail_url: null,
      },
    ],
    total: 1,
  },
  loading: false,
  error: false,
  selected: null as {
    id: string;
    name: { pt: string };
    sku: string | null;
  } | null,
  selectedCallback: null as ((value: { id: string } | null) => void) | null,
  onPageChange: vi.fn(),
  productQuery: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiProductsAdmin: (...args: unknown[]) => {
    mocks.productQuery(...args);
    return {
      data: mocks.products,
      isLoading: mocks.loading,
      isError: mocks.error,
    };
  },
  useGetApiProductsAdminId: () => ({
    data: mocks.selected ? { product: mocks.selected } : undefined,
  }),
}));
vi.mock("@/components/ui/combobox", () => ({
  Combobox: ({
    children,
    onValueChange,
    onOpenChange,
    disabled,
  }: React.PropsWithChildren<{
    onValueChange: (value: { id: string } | null) => void;
    onOpenChange: (open: boolean) => void;
    disabled: boolean;
  }>) => {
    mocks.selectedCallback = onValueChange;
    return (
      <div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onOpenChange(true)}
        >
          Abrir seletor
        </button>
        {children}
      </div>
    );
  },
  ComboboxInput: ({
    placeholder,
    disabled,
    showClear,
    onChange,
  }: {
    placeholder: string;
    disabled: boolean;
    showClear: boolean;
    onChange: React.ChangeEventHandler<HTMLInputElement>;
  }) => (
    <>
      <input
        aria-label="Buscar produto"
        placeholder={placeholder}
        disabled={disabled}
        onChange={onChange}
      />
      {showClear && (
        <button type="button" onClick={() => mocks.selectedCallback?.(null)}>
          Limpar seleção
        </button>
      )}
    </>
  ),
  ComboboxContent: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  ComboboxEmpty: ({ children }: React.PropsWithChildren) => <p>{children}</p>,
  ComboboxList: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  ComboboxItem: ({
    children,
    value,
  }: React.PropsWithChildren<{ value: { id: string } }>) => (
    <button type="button" onClick={() => mocks.selectedCallback?.(value)}>
      {children}
    </button>
  ),
}));
vi.mock("./admin-pagination", () => ({
  AdminPagination: ({
    onPageChange,
  }: {
    onPageChange: (page: number) => void;
  }) => (
    <button type="button" onClick={() => onPageChange(2)}>
      Próxima página
    </button>
  ),
}));

import { AdminProductPicker } from "./admin-product-picker";

describe("AdminProductPicker", () => {
  beforeEach(() => {
    mocks.products = {
      items: [
        {
          id: "product-1",
          name: "Amplificador 900",
          sku: "ST-900",
          category: "Amplificadores",
          line: "Série 9",
          thumbnail_url: null,
        },
      ],
      total: 1,
    };
    mocks.loading = false;
    mocks.error = false;
    mocks.selected = null;
    mocks.onPageChange.mockReset();
    mocks.productQuery.mockClear();
  });

  it("opens a searchable product list and returns the chosen product ID", () => {
    const onChange = vi.fn();
    render(
      <AdminProductPicker
        value=""
        onChange={onChange}
        categoryId="audio"
        lineId="series-9"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Abrir seletor" }));
    expect(screen.getByText("Amplificador 900")).toBeInTheDocument();
    expect(
      screen.getByText("ST-900 · Amplificadores · Série 9"),
    ).toBeInTheDocument();
    expect(mocks.productQuery).toHaveBeenLastCalledWith(
      {
        q: undefined,
        category_id: "audio",
        line_id: "series-9",
        page: 1,
        pageSize: 8,
      },
      { query: { enabled: true } },
    );

    fireEvent.click(screen.getByRole("button", { name: /Amplificador 900/ }));
    expect(onChange).toHaveBeenCalledWith("product-1");
  });

  it("shows loading and failure feedback for the product list", () => {
    mocks.loading = true;
    const view = render(<AdminProductPicker value="" onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir seletor" }));
    expect(screen.getByText("Carregando produtos...")).toBeInTheDocument();

    mocks.loading = false;
    mocks.error = true;
    view.rerender(<AdminProductPicker value="" onChange={vi.fn()} />);
    expect(
      screen.getByText("Não foi possível carregar os produtos."),
    ).toBeInTheDocument();
  });

  it("uses the selected product label and supports clearing it", () => {
    mocks.selected = {
      id: "product-2",
      name: { pt: "Produto atual" },
      sku: null,
    };
    const onChange = vi.fn();
    render(<AdminProductPicker value="product-2" onChange={onChange} />);

    expect(screen.getByPlaceholderText("Produto atual")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpar seleção" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});
