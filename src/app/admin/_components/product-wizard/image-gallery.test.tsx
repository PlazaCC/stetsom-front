import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ImageGallery } from "./image-gallery";

vi.mock("@/app/admin/_components/crud/sortable-list", () => ({
  SortableList: ({
    items,
    renderItem,
    append,
  }: {
    items: { id: string }[];
    renderItem: (
      item: { id: string },
      handle: React.ReactNode,
      controls: { position: number; isDragging: boolean },
    ) => React.ReactNode;
    append: React.ReactNode;
  }) => (
    <div>
      {items.map((item, index) => (
        <div key={item.id}>
          {renderItem(item, <button type="button">Arrastar</button>, {
            position: index,
            isDragging: false,
          })}
        </div>
      ))}
      {append}
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryPickerModal: ({
    onPick,
  }: {
    onPick: (asset: { library_id: string; file_url: string }) => void;
  }) => (
    <div role="dialog">
      <button
        type="button"
        onClick={() =>
          onPick({ library_id: "asset-1", file_url: "/library/capa.webp" })
        }
      >
        Usar imagem da biblioteca
      </button>
    </div>
  ),
}));

describe("ImageGallery", () => {
  it("adds a library image, keeps one highlight, and removes the selected image", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ImageGallery images={[]} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Foto de capa" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Usar imagem da biblioteca" }),
    );

    const added = onChange.mock.calls[0]?.[0];
    expect(added).toEqual([
      expect.objectContaining({
        id: expect.any(String),
        library_id: "asset-1",
        preview_url: "/library/capa.webp",
        order: 0,
        is_highlight: false,
      }),
    ]);

    onChange.mockClear();
    rerender(
      <ImageGallery
        images={[
          { ...added[0], id: "image-1", order: 0, is_highlight: true },
          {
            id: "image-2",
            library_id: "asset-2",
            preview_url: "/library/segunda.webp",
            order: 1,
            is_highlight: false,
          },
        ]}
        onChange={onChange}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Usar como banner de destaque" }),
    );
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "image-1", is_highlight: false }),
      expect.objectContaining({ id: "image-2", is_highlight: true }),
    ]);

    fireEvent.click(screen.getAllByRole("button", { name: "Remover" })[0]!);
    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: "image-2", order: 0 }),
    ]);
  });
});
