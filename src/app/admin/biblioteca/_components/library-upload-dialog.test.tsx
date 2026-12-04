import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  DialogBody: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  DialogContent: ({ children }: React.PropsWithChildren) => (
    <section>{children}</section>
  ),
  DialogDescription: ({ children }: React.PropsWithChildren) => (
    <p>{children}</p>
  ),
  DialogFooter: ({ children }: React.PropsWithChildren) => (
    <footer>{children}</footer>
  ),
  DialogHeader: ({ children }: React.PropsWithChildren) => (
    <header>{children}</header>
  ),
  DialogTitle: ({ children }: React.PropsWithChildren) => <h1>{children}</h1>,
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    disabled,
  }: {
    value: string;
    onValueChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <select
      aria-label="Categoria"
      value={value}
      disabled={disabled}
      onChange={(event) => onValueChange(event.target.value)}
    >
      <option value="IMAGE">Fotos</option>
      <option value="CATEGORY_ICON">Ícones de categoria</option>
      <option value="VIDEO">Vídeo</option>
    </select>
  ),
  SelectContent: () => null,
  SelectItem: () => null,
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

import { LibraryUploadDialog } from "./library-upload-dialog";

describe("LibraryUploadDialog", () => {
  beforeEach(() => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  it("filters files, lets editors choose categories, uploads once, and closes cleanly", async () => {
    const uploadItems = vi.fn(() => [
      {
        id: "upload-1",
        fileName: "capa.png",
        status: "uploading" as const,
        progress: 40,
      },
    ]);
    const onOpenChange = vi.fn();
    const view = render(
      <LibraryUploadDialog
        open
        initialFiles={[new File(["img"], "capa.png", { type: "image/png" })]}
        preferredType="IMAGE"
        accept="image/*,.pdf"
        entries={[]}
        isUploading={false}
        uploadItems={uploadItems}
        onOpenChange={onOpenChange}
      />,
    );

    expect(screen.getByText(/1 arquivo/)).toBeInTheDocument();
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
    fireEvent.change(screen.getByRole("combobox", { name: "Categoria" }), {
      target: { value: "CATEGORY_ICON" },
    });
    expect(screen.getByText("1× Ícones de categoria")).toBeInTheDocument();

    const input = document.querySelector('input[type="file"]')!;
    fireEvent.change(input, {
      target: {
        files: [new File(["bad"], "script.js", { type: "text/javascript" })],
      },
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 arquivo foi ignorado",
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));
    expect(uploadItems).toHaveBeenCalledWith([
      { file: expect.any(File), type: "CATEGORY_ICON" },
    ]);
    expect(
      screen.getByRole("button", { name: "Envio concluído" }),
    ).toBeDisabled();

    view.rerender(
      <LibraryUploadDialog
        open
        accept="image/*,.pdf"
        entries={[
          {
            id: "upload-1",
            fileName: "capa.png",
            status: "done",
            progress: 100,
          },
        ]}
        isUploading={false}
        uploadItems={uploadItems}
        onOpenChange={onOpenChange}
      />,
    );
    expect(screen.getByLabelText("Enviado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not close while a background upload is active", () => {
    const onOpenChange = vi.fn();
    render(
      <LibraryUploadDialog
        open
        initialFiles={[
          new File(["x"], "guide.pdf", { type: "application/pdf" }),
        ]}
        accept=".pdf"
        entries={[]}
        isUploading
        uploadItems={vi.fn()}
        onOpenChange={onOpenChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(
      screen.queryByText("Arraste os arquivos para cá"),
    ).not.toBeInTheDocument();
  });

  it("accepts dropped files, counts rejected files, and releases a removed preview", () => {
    render(
      <LibraryUploadDialog
        open
        preferredType="IMAGE"
        accept="image/*"
        entries={[]}
        isUploading={false}
        uploadItems={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    const dropzone = screen
      .getByText("Arraste os arquivos para cá")
      .closest("[role=button]")!;
    const image = new File(["image"], "cover.webp", { type: "image/webp" });
    const document = new File(["pdf"], "manual.pdf", {
      type: "application/pdf",
    });

    fireEvent.dragEnter(dropzone, { dataTransfer: { files: [] } });
    fireEvent.drop(dropzone, { dataTransfer: { files: [image, document] } });

    expect(screen.getByText("cover.webp")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 arquivo foi ignorado",
    );
    expect(screen.getByText("1× Fotos")).toBeInTheDocument();
    expect(URL.createObjectURL).toHaveBeenCalledWith(image);

    fireEvent.click(screen.getByRole("button", { name: "Remover cover.webp" }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    expect(screen.queryByText("Arquivos selecionados")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Envio concluído" }),
    ).toBeDisabled();
  });

  it("shows upload errors on the matching queued file and prevents duplicate submission", () => {
    const uploadItems = vi.fn(() => [
      {
        id: "upload-failed",
        fileName: "cover.webp",
        status: "error" as const,
        progress: 0,
        error: "Armazenamento indisponível",
      },
    ]);
    const props = {
      open: true,
      initialFiles: [new File(["image"], "cover.webp", { type: "image/webp" })],
      accept: "image/*",
      isUploading: false,
      uploadItems,
      onOpenChange: vi.fn(),
    };
    const view = render(<LibraryUploadDialog {...props} entries={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));

    view.rerender(
      <LibraryUploadDialog
        {...props}
        entries={[
          {
            id: "upload-failed",
            fileName: "cover.webp",
            status: "error",
            progress: 0,
            error: "Armazenamento indisponível",
          },
        ]}
      />,
    );

    expect(screen.getByText("Armazenamento indisponível")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Envio concluído" }),
    ).toBeDisabled();
    expect(uploadItems).toHaveBeenCalledOnce();
  });
});
