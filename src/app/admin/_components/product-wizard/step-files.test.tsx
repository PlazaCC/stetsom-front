import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StepFiles } from "./step-files";
import { initWizardState, type WizardFile } from "./wizard-store";

vi.mock("./file-dropzone", () => ({
  FileDropzone: ({
    type,
    files,
    onAdd,
    onRemove,
  }: {
    type: string;
    files: WizardFile[];
    onAdd: (file: WizardFile) => void;
    onRemove: (id: string) => void;
  }) => (
    <div data-testid={`dropzone-${type}`}>
      {files.map((file) => (
        <span key={file.id}>{file.filename}</span>
      ))}
      <button
        type="button"
        onClick={() =>
          onAdd({
            id: "new",
            library_id: "asset-new",
            file_url: "https://cdn.test/new.pdf",
            filename: "new.pdf",
            type: type as WizardFile["type"],
            is_active: true,
          })
        }
      >
        Adicionar {type}
      </button>
      <button type="button" onClick={() => files[0] && onRemove(files[0].id)}>
        Remover {type}
      </button>
    </div>
  ),
}));

const file = (
  id: string,
  type: WizardFile["type"],
  filename: string,
): WizardFile => ({
  id,
  library_id: `asset-${id}`,
  file_url: `https://cdn.test/${filename}`,
  filename,
  type,
  is_active: true,
});

describe("product file sections", () => {
  it("groups existing files by asset type and keeps legacy PDFs visible and removable", () => {
    const dispatch = vi.fn();
    const state = {
      ...initWizardState("edit"),
      files: [
        file("legacy", "PDF", "legacy.pdf"),
        file("manual", "MANUAL", "guide.pdf"),
        file("image", "CDS_AND_PHOTOS", "gallery.zip"),
      ],
    };
    render(<StepFiles state={state} dispatch={dispatch} compact />);
    expect(screen.getByText("Manuais")).toBeInTheDocument();
    expect(screen.getByText("CDs e Fotos")).toBeInTheDocument();
    expect(screen.getByText("PDFs sem categoria")).toBeInTheDocument();
    expect(screen.getByText("legacy.pdf")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "remove_file",
      id: "legacy",
    });
  });

  it("dispatches an added file from its dropzone", () => {
    const dispatch = vi.fn();
    render(<StepFiles state={initWizardState("create")} dispatch={dispatch} />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar MANUAL" }));
    expect(dispatch).toHaveBeenCalledWith({
      type: "add_file",
      file: expect.objectContaining({
        id: "new",
        type: "MANUAL",
        filename: "new.pdf",
      }),
    });
    expect(screen.queryByText("PDFs sem categoria")).not.toBeInTheDocument();
  });
});
