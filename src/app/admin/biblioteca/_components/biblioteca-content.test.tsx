import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  query: vi.fn(),
  delete: vi.fn(),
  clearFinished: vi.fn(),
  uploadItems: vi.fn(),
  data: {
    total: 30,
    items: [{ id: "asset-1", filename: "capa.webp", type: "IMAGE" }],
  },
  isError: false,
  isLoading: false,
}));
const toast = vi.hoisted(() => ({ deleted: vi.fn(), apiError: vi.fn() }));

vi.mock("@/api/stetsom", () => ({
  deleteApiLibraryId: state.delete,
  getGetApiLibraryQueryKey: () => ["library"],
  useGetApiLibrary: state.query,
}));
vi.mock("@/hooks/use-admin-toast", () => ({ useAdminToast: () => toast }));
vi.mock("@/hooks/use-upload", () => ({
  useLibraryUpload: () => ({
    entries: [],
    isUploading: false,
    clearFinished: state.clearFinished,
    uploadItems: state.uploadItems,
  }),
}));
vi.mock("next/link", () => ({
  default: ({
    children,
    ...props
  }: React.PropsWithChildren<Record<string, unknown>>) => (
    <a {...props}>{children}</a>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({
    open,
    onConfirm,
    onCancel,
  }: {
    open: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <button onClick={onConfirm}>Excluir</button>
        <button onClick={onCancel}>Cancelar excluir</button>
      </div>
    ) : null,
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    header,
    children,
  }: React.PropsWithChildren<{ header: React.ReactNode }>) => (
    <main>
      {header}
      {children}
    </main>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-pagination", () => ({
  AdminPagination: ({
    onPageChange,
  }: {
    onPageChange: (page: number) => void;
  }) => <button onClick={() => onPageChange(2)}>Próxima página</button>,
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value: string | string[];
    onValueChange: (value: unknown) => void;
    children: React.ReactNode;
  }) => (
    <div>
      <button
        onClick={() =>
          onValueChange(Array.isArray(value) ? ["IMAGE"] : "tagged")
        }
      >
        {Array.isArray(value) ? "Categorias" : "Status de tags"}
      </button>
      {children}
    </div>
  ),
  SelectContent: ({ children }: React.PropsWithChildren) => <>{children}</>,
  SelectItem: ({ children }: React.PropsWithChildren<{ value: string }>) => (
    <span>{children}</span>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
}));
vi.mock("./library-content-header", () => ({
  LibraryContentHeader: ({
    query,
    onQueryChange,
    onViewModeChange,
    onUploadRequest,
  }: {
    query: string;
    onQueryChange: (query: string) => void;
    onViewModeChange: (mode: "grid" | "table") => void;
    onUploadRequest?: () => void;
  }) => (
    <header>
      <input
        aria-label="Buscar arquivos"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      <button onClick={() => onViewModeChange("grid")}>Grade</button>
      <button onClick={() => onViewModeChange("table")}>Tabela</button>
      <button onClick={onUploadRequest}>Enviar conteúdo</button>
    </header>
  ),
}));
vi.mock("./asset-grid", () => ({
  AssetGrid: ({
    assets,
    emptyLabel,
    emptyDescription,
    emptyAction,
    onEdit,
    onDelete,
  }: {
    assets: { id: string; filename: string }[];
    emptyLabel: string;
    emptyDescription: string;
    emptyAction?: React.ReactNode;
    onEdit: (asset: never) => void;
    onDelete: (asset: never) => void;
  }) => (
    <div>
      {assets.length ? (
        assets.map((asset) => (
          <div key={asset.id}>
            {asset.filename}
            <button onClick={() => onEdit(asset as never)}>Editar asset</button>
            <button onClick={() => onDelete(asset as never)}>
              Excluir asset
            </button>
          </div>
        ))
      ) : (
        <>
          <p>{emptyLabel}</p>
          <p>{emptyDescription}</p>
          {emptyAction}
        </>
      )}
    </div>
  ),
}));
vi.mock("./asset-table", () => ({
  AssetTable: () => <div>Tabela da biblioteca</div>,
}));
vi.mock("./edit-asset-dialog", () => ({
  EditAssetDialog: ({
    onClose,
    onSaved,
  }: {
    onClose: () => void;
    onSaved: () => void;
  }) => (
    <div role="dialog">
      <button onClick={onSaved}>Salvar asset</button>
      <button onClick={onClose}>Fechar edição</button>
    </div>
  ),
}));
vi.mock("./library-upload-dialog", () => ({
  LibraryUploadDialog: ({
    open,
    initialFiles,
    onOpenChange,
  }: {
    open: boolean;
    initialFiles: File[];
    onOpenChange: (open: boolean) => void;
  }) =>
    open ? (
      <div role="dialog">
        {initialFiles.map((file) => file.name)}
        <button onClick={() => onOpenChange(false)}>Fechar upload</button>
      </div>
    ) : null,
}));
vi.mock("./library-dropzone", () => ({
  LibraryDropzone: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
}));

import { BibliotecaContent } from "./biblioteca-content";

function renderContent(activeTab?: "photos") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BibliotecaContent activeTab={activeTab} />
    </QueryClientProvider>,
  );
}

describe("BibliotecaContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.query.mockImplementation(() => ({
      data: state.data,
      isError: state.isError,
      isLoading: state.isLoading,
    }));
    state.data = {
      total: 30,
      items: [{ id: "asset-1", filename: "capa.webp", type: "IMAGE" }],
    };
    state.isError = false;
    state.isLoading = false;
  });

  it("filters, paginates, switches views, edits, uploads, and deletes assets", async () => {
    renderContent();
    expect(screen.getByText("capa.webp")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Buscar arquivos" }), {
      target: { value: "capa" },
    });
    expect(state.query).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: "capa", offset: 0 }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Categorias" }));
    expect(state.query).toHaveBeenLastCalledWith(
      expect.objectContaining({ types: "IMAGE", offset: 0 }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Status de tags" }));
    expect(state.query).toHaveBeenLastCalledWith(
      expect.objectContaining({ tagged: true }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(state.query).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: 24 }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Tabela" }));
    expect(screen.getByText("Tabela da biblioteca")).toBeInTheDocument();
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["img"], "novo.png", { type: "image/png" })] },
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar upload" }));
    expect(state.clearFinished).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Grade" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar asset" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar asset" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir asset" }));
    fireEvent.click(screen.getByRole("button", { name: /^Excluir$/ }));
    await waitFor(() => expect(state.delete).toHaveBeenCalledWith("asset-1"));
    expect(toast.deleted).toHaveBeenCalledWith("capa.webp");
  });

  it("renders loading, session error, active-tab upload rules, and empty states", () => {
    state.isLoading = true;
    const loading = renderContent();
    expect(
      screen.getByRole("status", { name: "Carregando arquivos" }),
    ).toBeInTheDocument();
    loading.unmount();

    state.isLoading = false;
    state.isError = true;
    const error = renderContent();
    expect(
      screen.getByText("Sessão expirada ou sem permissão."),
    ).toBeInTheDocument();
    error.unmount();

    state.isError = false;
    state.data = { total: 0, items: [] };
    renderContent("photos");
    expect(screen.getByText("Nenhuma foto encontrada.")).toBeInTheDocument();
  });
});
