import { fireEvent, render, screen } from "@testing-library/react";
import type { LibraryAsset } from "@/api/stetsom/model";
import { LibraryAssetType } from "@/api/stetsom/model";
import { FileText } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
}));

import { AssetTable } from "./asset-table";

const asset = (overrides: Partial<LibraryAsset> = {}): LibraryAsset => ({
  id: "manual-1",
  filename: "manual.pdf",
  type: LibraryAssetType.MANUAL,
  alt: { pt: "Manual do produto" },
  tags: [],
  redirect_paths: [],
  current_version_id: "v1",
  versions: [
    {
      version_id: "v1",
      file_url: "/manual.pdf",
      size_bytes: 1024,
      created_at: "2025-02-01T00:00:00.000Z",
      created_by: "admin",
    },
  ],
  created_at: "2025-02-01T00:00:00.000Z",
  created_by: "admin",
  ...overrides,
});

describe("AssetTable", () => {
  it("renders a contextual empty state when the current shelf has no assets", () => {
    render(
      <AssetTable
        assets={[]}
        emptyLabel="Nenhum manual"
        emptyDescription="Envie o primeiro manual."
        emptyIcon={FileText}
        emptyAction={<button type="button">Enviar manual</button>}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("Nenhum manual")).toBeInTheDocument();
    expect(screen.getByText("Envie o primeiro manual.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar manual" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows version metadata and exposes independent open, edit and delete actions", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <AssetTable
        assets={[asset()]}
        emptyLabel="Vazio"
        emptyDescription=""
        emptyIcon={FileText}
        emptyAction={null}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    expect(
      screen.getByRole("columnheader", { name: "Versões" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir" })).toHaveAttribute(
      "href",
      "/manual.pdf",
    );
    expect(screen.getByRole("link", { name: "Abrir" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    fireEvent.click(screen.getByRole("button", { name: "manual.pdf" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    expect(onEdit).toHaveBeenCalledTimes(2);
    expect(onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: "manual-1" }),
    );
    expect(screen.getByText("v1")).toBeInTheDocument();
  });

  it("keeps missing version data readable and uses the asset filename as image text", () => {
    render(
      <AssetTable
        assets={[
          asset({
            filename: "capa.webp",
            type: LibraryAssetType.IMAGE,
            alt: { pt: " " },
            versions: [
              {
                version_id: "v1",
                file_url: "/capa.webp",
                size_bytes: 0,
                created_at: "2025-02-01T00:00:00.000Z",
                created_by: "admin",
              },
            ],
            current_version_id: "missing",
          }),
          asset({
            id: "legacy-manual",
            filename: "manual-antigo.pdf",
            versions: [],
            current_version_id: "missing",
          }),
        ]}
        emptyLabel="Vazio"
        emptyDescription=""
        emptyIcon={FileText}
        emptyAction={null}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByRole("img", { name: "capa.webp" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "—" })).toBeInTheDocument();
    expect(screen.getAllByRole("cell", { name: "0 B" })).toHaveLength(2);
  });
});
