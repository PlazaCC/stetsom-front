import { act, fireEvent, render, screen } from "@testing-library/react";
import type { LibraryAsset } from "@/api/stetsom/model";
import { LibraryAssetType } from "@/api/stetsom/model";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssetGridCard } from "./asset-grid-card";

const asset = (overrides: Partial<LibraryAsset> = {}): LibraryAsset => ({
  id: "asset-1",
  filename: "capa.webp",
  type: LibraryAssetType.IMAGE,
  alt: { pt: "Foto do produto" },
  tags: [],
  redirect_paths: [],
  current_version_id: "v2",
  versions: [
    {
      version_id: "v1",
      file_url: "/old.webp",
      size_bytes: 100,
      created_at: "2025-01-01T00:00:00.000Z",
      created_by: "admin",
    },
    {
      version_id: "v2",
      file_url: "/current.webp",
      size_bytes: 2048,
      width: 640,
      height: 480,
      created_at: "2025-02-01T00:00:00.000Z",
      created_by: "admin",
    },
  ],
  created_at: "2025-01-01T00:00:00.000Z",
  created_by: "admin",
  ...overrides,
});

afterEach(() => {
  vi.useRealTimers();
});

describe("AssetGridCard", () => {
  it("provides a native edit control with the current preview and version details", () => {
    const onEdit = vi.fn();
    render(
      <AssetGridCard asset={asset()} onEdit={onEdit} onDelete={vi.fn()} />,
    );

    const edit = screen.getByRole("button", { name: "Editar capa.webp" });
    expect(edit).toContainElement(
      screen.getByRole("img", { name: "Foto do produto" }),
    );
    expect(screen.getByText("2.0 KB · 640×480 · v2")).toBeInTheDocument();
    fireEvent.click(edit);
    expect(onEdit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "asset-1" }),
    );
  });

  it("keeps copy and delete actions separate from opening the asset", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <AssetGridCard asset={asset()} onEdit={onEdit} onDelete={onDelete} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Copiar URL" }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(writeText).toHaveBeenCalledWith("/current.webp");
    expect(
      screen.getByRole("button", { name: "URL copiada" }),
    ).toBeInTheDocument();
    expect(onEdit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: "asset-1" }),
    );
    expect(onEdit).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1800));
    expect(
      screen.getByRole("button", { name: "Copiar URL" }),
    ).toBeInTheDocument();
  });

  it("uses the asset type icon when no current image URL is available", () => {
    render(
      <AssetGridCard
        asset={asset({
          type: LibraryAssetType.MANUAL,
          current_version_id: "missing",
        })}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar capa.webp" }),
    ).toBeInTheDocument();
  });
});
