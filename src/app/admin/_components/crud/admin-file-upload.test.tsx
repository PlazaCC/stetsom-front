import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminFileUpload } from "./admin-file-upload";

describe("AdminFileUpload", () => {
  it("collects multiple files, allows removal, and resets the native input", () => {
    const onUpload = vi.fn();
    render(
      <AdminFileUpload
        multiple
        onUpload={onUpload}
        accept="image/*"
        description="Imagens do produto"
      />,
    );
    const input = document.querySelector('input[type="file"]')!;
    const files = [new File(["a"], "frente.png"), new File(["b"], "verso.png")];
    fireEvent.change(input, { target: { files } });
    expect(input).toHaveValue("");
    expect(screen.getByText("frente.png")).toBeInTheDocument();
    expect(screen.getByText("verso.png")).toBeInTheDocument();
    expect(onUpload).toHaveBeenLastCalledWith(files);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Remover arquivo" })[0]!,
    );
    expect(screen.queryByText("frente.png")).not.toBeInTheDocument();
    expect(screen.getByText("verso.png")).toBeInTheDocument();
    expect(onUpload).toHaveBeenLastCalledWith([files[1]]);
  });

  it("supports drag and drop and clears the list for externally managed uploads", () => {
    const onUpload = vi.fn();
    const { rerender } = render(<AdminFileUpload onUpload={onUpload} />);
    const file = new File(["image"], "dropped.webp");
    const dropzone = screen
      .getByText("Clique para fazer upload ou arraste o arquivo")
      .closest("label")!;
    fireEvent.dragOver(dropzone);
    const drop = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(drop, "dataTransfer", { value: { files: [file] } });
    fireEvent(dropzone, drop);
    expect(onUpload).toHaveBeenCalledWith([file]);
    expect(screen.getByText("dropped.webp")).toBeInTheDocument();
    rerender(<AdminFileUpload clearOnUpload onUpload={onUpload} />);
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });
    expect(onUpload).toHaveBeenLastCalledWith([file]);
    expect(screen.queryByText("dropped.webp")).not.toBeInTheDocument();
  });

  it("ignores file input changes when disabled", () => {
    const onUpload = vi.fn();
    render(<AdminFileUpload disabled onUpload={onUpload} />);
    const input = document.querySelector('input[type="file"]')!;
    expect(input).toBeDisabled();
    fireEvent.change(input, {
      target: { files: [new File(["x"], "ignored.png")] },
    });
    expect(onUpload).not.toHaveBeenCalled();
    expect(screen.queryByText("ignored.png")).not.toBeInTheDocument();
  });
});
