import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FileText } from "lucide-react";
import { LibraryAssetType } from "@/api/stetsom/model";
import { FileDropzone } from "./file-dropzone";

const mocks = vi.hoisted(() => ({
  patchLibrary: vi.fn(),
  apiError: vi.fn(),
  onAdd: vi.fn(),
  onRemove: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({ patchApiLibraryId: mocks.patchLibrary }));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ apiError: mocks.apiError }),
}));
vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryPickerModal: ({
    type,
    listTypes,
    onPick,
    onClose,
  }: {
    type: string;
    listTypes?: string[];
    onPick: (asset: {
      library_id: string;
      file_url: string;
      type: string;
    }) => void;
    onClose: () => void;
  }) => (
    <div
      role="dialog"
      aria-label="Biblioteca"
      data-types={listTypes?.join(",")}
    >
      <span>{type}</span>
      <button
        type="button"
        onClick={() =>
          onPick({
            library_id: "asset-1",
            file_url: "/manual.pdf",
            type: "PDF",
          })
        }
      >
        Selecionar PDF legado
      </button>
      <button type="button" onClick={onClose}>
        Fechar biblioteca
      </button>
    </div>
  ),
}));

describe("FileDropzone", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.patchLibrary.mockResolvedValue(undefined);
  });

  it("reclassifies a legacy PDF before linking it to a manual section", async () => {
    render(
      <FileDropzone
        type={LibraryAssetType.MANUAL}
        icon={FileText}
        files={[]}
        onAdd={mocks.onAdd}
        onRemove={mocks.onRemove}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Selecionar da biblioteca/ }),
    );
    expect(screen.getByRole("dialog", { name: "Biblioteca" })).toHaveAttribute(
      "data-types",
      "MANUAL,PDF",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar PDF legado" }),
    );

    await waitFor(() =>
      expect(mocks.patchLibrary).toHaveBeenCalledWith("asset-1", {
        type: LibraryAssetType.MANUAL,
      }),
    );
    expect(mocks.onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        library_id: "asset-1",
        filename: "manual.pdf",
        type: LibraryAssetType.MANUAL,
        is_active: true,
      }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the picker open and reports a classification failure", async () => {
    const error = new Error("request failed");
    mocks.patchLibrary.mockRejectedValueOnce(error);
    render(
      <FileDropzone
        type={LibraryAssetType.CERTIFICATE}
        icon={FileText}
        files={[]}
        onAdd={mocks.onAdd}
        onRemove={mocks.onRemove}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Selecionar da biblioteca/ }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar PDF legado" }),
    );

    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        error,
        "Não foi possível classificar o PDF",
      ),
    );
    expect(mocks.onAdd).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("hides the picker for a populated single-file section and removes the linked file", () => {
    render(
      <FileDropzone
        type={LibraryAssetType.IMAGE_PACK}
        icon={FileText}
        multiple={false}
        files={[
          {
            id: "file-1",
            library_id: "asset-1",
            file_url: "/pack.zip",
            filename: "pack.zip",
            type: LibraryAssetType.IMAGE_PACK,
            is_active: true,
          },
        ]}
        onAdd={mocks.onAdd}
        onRemove={mocks.onRemove}
      />,
    );

    expect(
      screen.queryByRole("button", { name: /Selecionar da biblioteca/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(mocks.onRemove).toHaveBeenCalledWith("file-1");
  });
});
