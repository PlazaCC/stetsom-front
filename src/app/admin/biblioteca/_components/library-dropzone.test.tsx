import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  filterAcceptedFiles,
  LibraryDropzone,
  matchesAccept,
} from "./library-dropzone";

const file = (name: string, type = "") => new File(["content"], name, { type });

describe("library dropzone", () => {
  it("matches MIME, wildcard, extension, and browser MIME fallback rules", () => {
    expect(matchesAccept(file("cover.png", "image/png"), "image/*")).toBe(true);
    expect(matchesAccept(file("manual.PDF"), "application/pdf")).toBe(true);
    expect(matchesAccept(file("model.glb"), "model/gltf-binary")).toBe(true);
    expect(matchesAccept(file("asset.zip"), "application/zip")).toBe(true);
    expect(matchesAccept(file("notes.txt", "text/plain"), "image/*,.pdf")).toBe(
      false,
    );
    expect(matchesAccept(file("anything.bin"), "*,text/plain")).toBe(true);
    expect(matchesAccept(file("anything.bin"), "  ")).toBe(true);
    expect(
      filterAcceptedFiles(
        [file("a.png", "image/png"), file("b.pdf")],
        "image/*",
      ),
    ).toEqual([expect.objectContaining({ name: "a.png" })]);
  });

  it("shows a stable overlay for nested file drags and only uploads accepted files", () => {
    const onDrop = vi.fn();
    const { container } = render(
      <LibraryDropzone accept="image/*" onDrop={onDrop}>
        <button>Child</button>
      </LibraryDropzone>,
    );
    const zone = container.firstElementChild!;
    const fileDrag = {
      dataTransfer: {
        types: ["Files"],
        files: [
          file("one.png", "image/png"),
          file("two.pdf", "application/pdf"),
        ],
        dropEffect: "none",
      },
    };
    fireEvent.dragEnter(zone, fileDrag);
    expect(
      screen.getByText("Solte para enviar à biblioteca"),
    ).toBeInTheDocument();
    fireEvent.dragEnter(
      screen.getByRole("button", { name: "Child" }),
      fileDrag,
    );
    fireEvent.dragLeave(screen.getByRole("button", { name: "Child" }));
    expect(
      screen.getByText("Solte para enviar à biblioteca"),
    ).toBeInTheDocument();
    fireEvent.dragOver(zone, fileDrag);
    expect(fileDrag.dataTransfer.dropEffect).toBe("copy");
    fireEvent.drop(zone, fileDrag);
    expect(onDrop).toHaveBeenCalledWith([
      expect.objectContaining({ name: "one.png" }),
    ]);
    expect(
      screen.queryByText("Solte para enviar à biblioteca"),
    ).not.toBeInTheDocument();
  });

  it("ignores non-file and disabled drags and handles drops with no accepted files", () => {
    const onDrop = vi.fn();
    const { container, rerender } = render(
      <LibraryDropzone accept="image/*" onDrop={onDrop}>
        Area
      </LibraryDropzone>,
    );
    const zone = container.firstElementChild!;
    fireEvent.dragEnter(zone, { dataTransfer: { types: ["text/plain"] } });
    expect(
      screen.queryByText("Solte para enviar à biblioteca"),
    ).not.toBeInTheDocument();
    fireEvent.drop(zone, {
      dataTransfer: {
        types: ["Files"],
        files: [file("manual.pdf", "application/pdf")],
      },
    });
    expect(onDrop).not.toHaveBeenCalled();
    rerender(
      <LibraryDropzone disabled accept="*/*" onDrop={onDrop}>
        Area
      </LibraryDropzone>,
    );
    fireEvent.dragEnter(zone, { dataTransfer: { types: ["Files"] } });
    fireEvent.drop(zone, {
      dataTransfer: { types: ["Files"], files: [file("image.png")] },
    });
    expect(onDrop).not.toHaveBeenCalled();
  });
});
