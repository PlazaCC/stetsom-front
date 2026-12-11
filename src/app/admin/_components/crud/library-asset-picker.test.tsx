import React from "react";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  assets: [] as never[],
  total: 0,
  loading: false,
  resolved: undefined as unknown,
  resolving: false,
  entries: [] as never[],
  uploading: false,
  upload: vi.fn(),
  listArgs: [] as unknown[],
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiLibrary: (args: unknown) => {
    mocks.listArgs.push(args);
    return {
      data: { items: mocks.assets, total: mocks.total },
      isLoading: mocks.loading,
    };
  },
  useGetApiLibraryId: () => ({
    data: mocks.resolved,
    isLoading: mocks.resolving,
  }),
}));
vi.mock("@/hooks/use-upload", () => ({
  useLibraryUpload: () => ({
    entries: mocks.entries,
    isUploading: mocks.uploading,
    upload: mocks.upload,
  }),
}));
vi.mock("./admin-action-dialog", () => ({
  AdminActionDialog: ({
    title,
    description,
    headerContent,
    footerStart,
    footerEnd,
    children,
    onOpenChange,
    showCloseButton,
  }: React.PropsWithChildren<{
    title: string;
    description: string;
    headerContent: React.ReactNode;
    footerStart: React.ReactNode;
    footerEnd: React.ReactNode;
    onOpenChange: (open: boolean) => void;
    showCloseButton: boolean;
  }>) => (
    <section
      role="dialog"
      aria-label={title}
      data-description={description}
      data-close={showCloseButton}
    >
      {headerContent}
      {children}
      <footer>
        {footerStart}
        {footerEnd}
      </footer>
      <button onClick={() => onOpenChange(false)}>Fechar biblioteca</button>
    </section>
  ),
}));
vi.mock("./admin-file-upload", () => ({
  AdminFileUpload: ({
    onUpload,
    description,
  }: {
    onUpload: (files: File[]) => void;
    description: string;
  }) => (
    <div>
      <p>{description}</p>
      <button
        onClick={() =>
          onUpload([new File(["content"], "novo.webp", { type: "image/webp" })])
        }
      >
        Enviar arquivo teste
      </button>
    </div>
  ),
}));
vi.mock("./admin-input", () => ({
  AdminLabel: ({ children }: React.PropsWithChildren) => (
    <label>{children}</label>
  ),
}));
vi.mock("./admin-pagination", () => ({
  AdminPagination: ({
    page,
    onPageChange,
  }: {
    page: number;
    onPageChange: (page: number) => void;
  }) => <button onClick={() => onPageChange(page + 1)}>Página {page}</button>,
}));
vi.mock("./admin-search-input", () => ({
  AdminSearchInput: ({
    value,
    onChange,
    placeholder,
  }: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
  }) => (
    <input
      aria-label={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));
vi.mock("./admin-field-error", () => ({
  AdminFieldError: ({ message }: { message?: string }) =>
    message ? <p role="alert">{message}</p> : null,
}));

import { LibraryAssetPicker } from "./library-asset-picker";
import type { GetApiLibraryType } from "@/api/stetsom/model";

const asset = (patch: Record<string, unknown> = {}) => ({
  id: "asset-1",
  filename: "manual.pdf",
  type: "PDF",
  alt: { pt: "Manual" },
  current_version_id: "version-1",
  versions: [
    { version_id: "version-1", file_url: "https://cdn.test/manual.pdf" },
  ],
  ...patch,
});

describe("LibraryAssetPicker", () => {
  beforeEach(() => {
    mocks.assets = [asset()] as never[];
    mocks.total = 30;
    mocks.loading = false;
    mocks.resolved = undefined;
    mocks.resolving = false;
    mocks.entries = [];
    mocks.uploading = false;
    mocks.upload.mockReset().mockResolvedValue(undefined);
    mocks.listArgs = [];
  });

  it("resolves the current asset URL, opens the library and returns a selected file", () => {
    mocks.resolved = asset({
      current_version_id: "missing",
      versions: [
        { version_id: "fallback", file_url: "https://cdn.test/current.webp" },
      ],
    });
    const onChange = vi.fn();
    render(
      <LibraryAssetPicker
        label="Imagem de capa"
        type="IMAGE"
        value={{ library_id: "asset-1", file_url: "/old.webp" }}
        onChange={onChange}
      />,
    );
    expect(screen.getByAltText("")).toHaveAttribute(
      "src",
      "https://cdn.test/current.webp",
    );
    fireEvent.click(screen.getByRole("button", { name: "Trocar" }));
    const dialog = screen.getByRole("dialog", { name: "Biblioteca de mídia" });
    fireEvent.click(within(dialog).getByRole("button", { name: "manual.pdf" }));
    expect(onChange).toHaveBeenCalledWith({
      library_id: "asset-1",
      file_url: "https://cdn.test/manual.pdf",
      alt: { pt: "Manual" },
      type: "PDF",
    });
    expect(
      screen.queryByRole("dialog", { name: "Biblioteca de mídia" }),
    ).not.toBeInTheDocument();
  });

  it("supports fallback, unavailable references, upload limits and removing a selected asset", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <LibraryAssetPicker
        label="Documento"
        variant="file"
        type="PDF"
        value={{ library_id: "gone" }}
        onChange={onChange}
        error="Arquivo obrigatório"
        fieldPath="hero.file"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Remover arquivo indisponível" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Arquivo obrigatório");
    expect(screen.getByText(/Tamanho máximo:/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Remover arquivo indisponível" }),
    );
    expect(onChange).toHaveBeenCalledWith(null);

    mocks.resolved = undefined;
    rerender(
      <LibraryAssetPicker
        variant="file"
        type="PDF"
        value={{ file_url: "/selected.pdf" }}
        onChange={onChange}
      />,
    );
    expect(screen.getByText("selected.pdf")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("searches the library, resets pagination and can pick a just-uploaded asset", async () => {
    const uploaded = asset({
      id: "uploaded",
      filename: "novo.webp",
      type: "IMAGE",
      versions: [{ version_id: "v2", file_url: "/novo.webp" }],
    });
    const onChange = vi.fn();
    const props = {
      type: "CATEGORY_ICON" as const,
      listTypes: ["IMAGE", "CATEGORY_ICON"] as GetApiLibraryType[],
      hint: "Quadrado",
      onChange,
    };
    const { rerender } = render(<LibraryAssetPicker {...props} />);
    fireEvent.click(screen.getByRole("button", { name: "Selecionar imagem" }));
    const dialog = screen.getByRole("dialog", { name: "Biblioteca de ícones" });
    expect(dialog).toHaveAttribute(
      "data-description",
      expect.stringContaining("categoria"),
    );
    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "Buscar na biblioteca" }),
      { target: { value: "busca" } },
    );
    expect(mocks.listArgs.at(-1)).toMatchObject({
      types: "IMAGE,CATEGORY_ICON",
      q: "busca",
      offset: 0,
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Página 1" }));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Enviar novo" }),
    );
    expect(
      within(dialog).getByText(
        "Os arquivos enviados ficam disponíveis na biblioteca.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Enviar arquivo teste" }),
    );
    await waitFor(() =>
      expect(mocks.upload).toHaveBeenCalledWith(
        expect.any(Array),
        "CATEGORY_ICON",
      ),
    );
    mocks.entries = [
      {
        id: "entry-1",
        fileName: "novo.webp",
        status: "done",
        progress: 100,
        asset: uploaded,
      },
    ] as never[];
    rerender(<LibraryAssetPicker {...props} />);
    const uploadDialog = screen.getByRole("dialog", {
      name: "Biblioteca de ícones",
    });
    fireEvent.click(
      within(uploadDialog).getByRole("button", { name: "novo.webp" }),
    );
    expect(onChange).toHaveBeenCalledWith({
      library_id: "uploaded",
      file_url: "/novo.webp",
      alt: { pt: "Manual" },
      type: "IMAGE",
    });
  });

  it("shows empty and loading states and prevents closing while an upload is active", () => {
    mocks.assets = [];
    mocks.total = 0;
    const onChange = vi.fn();
    const { rerender } = render(
      <LibraryAssetPicker
        type="VIDEO"
        variant="file"
        value={null}
        onChange={onChange}
        hint="MP4 até 60 s"
        fallbackPreview={<span>Sem arquivo</span>}
      />,
    );

    expect(
      screen.getByRole("button", { name: /Selecionar arquivo/ }),
    ).toHaveTextContent("Sem arquivo");
    expect(
      screen.getByText(/MP4 até 60 s Tamanho máximo:/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Selecionar arquivo/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Nenhum asset encontrado.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Fechar biblioteca" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    mocks.loading = true;
    rerender(
      <LibraryAssetPicker
        type="VIDEO"
        variant="file"
        value={null}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Selecionar arquivo/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Carregando…");

    mocks.uploading = true;
    mocks.entries = [
      {
        id: "failed",
        fileName: "falhou.mp4",
        status: "error",
        error: "Formato inválido",
      },
      {
        id: "active",
        fileName: "enviando.mp4",
        status: "uploading",
        progress: 35,
      },
    ] as never[];
    rerender(
      <LibraryAssetPicker
        type="VIDEO"
        variant="file"
        value={null}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Enviar novo" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Formato inválido");
    expect(screen.getByRole("dialog")).toHaveTextContent("35%");
    expect(screen.getByRole("dialog")).toHaveAttribute("data-close", "false");
    fireEvent.click(screen.getByRole("button", { name: "Fechar biblioteca" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
