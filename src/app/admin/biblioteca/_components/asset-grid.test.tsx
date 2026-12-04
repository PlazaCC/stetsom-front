import { render, screen } from "@testing-library/react";
import type { LibraryAsset } from "@/api/stetsom/model";
import { LibraryAssetType } from "@/api/stetsom/model";
import type { UploadEntry } from "@/hooks/use-upload";
import { FileText } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { AssetGrid } from "./asset-grid";

vi.mock("./asset-grid-card", () => ({
  AssetGridCard: ({ asset }: { asset: LibraryAsset }) => (
    <article aria-label={asset.filename} />
  ),
}));
vi.mock("./upload-skeleton-card", () => ({
  UploadSkeletonCard: ({ entry }: { entry: UploadEntry }) => (
    <div data-testid="upload-entry">{entry.fileName}</div>
  ),
}));

const asset: LibraryAsset = {
  id: "asset-1",
  filename: "capa.webp",
  type: LibraryAssetType.IMAGE,
  tags: [],
  redirect_paths: [],
  current_version_id: "v1",
  versions: [],
  created_at: "2025-01-01T00:00:00.000Z",
  created_by: "admin",
};

const props = {
  uploads: [] as UploadEntry[],
  emptyLabel: "Nenhum arquivo",
  emptyDescription: "Envie um arquivo para começar.",
  emptyIcon: FileText,
  emptyAction: <button type="button">Enviar arquivo</button>,
  onEdit: vi.fn(),
  onDelete: vi.fn(),
};

describe("AssetGrid", () => {
  it("shows the configured empty state when there are no assets or active uploads", () => {
    render(<AssetGrid {...props} assets={[]} />);

    expect(screen.getByText("Nenhum arquivo")).toBeInTheDocument();
    expect(
      screen.getByText("Envie um arquivo para começar."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar arquivo" }),
    ).toBeInTheDocument();
  });

  it("keeps pending and failed uploads visible, hides completed uploads, then renders assets", () => {
    render(
      <AssetGrid
        {...props}
        assets={[asset]}
        uploads={[
          {
            id: "uploading",
            fileName: "enviando.webp",
            status: "uploading",
            progress: 40,
          },
          {
            id: "failed",
            fileName: "falhou.webp",
            status: "error",
            progress: 0,
          },
          {
            id: "done",
            fileName: "concluido.webp",
            status: "done",
            progress: 100,
          },
        ]}
      />,
    );

    expect(screen.getAllByTestId("upload-entry")).toHaveLength(2);
    expect(screen.getByText("enviando.webp")).toBeInTheDocument();
    expect(screen.getByText("falhou.webp")).toBeInTheDocument();
    expect(screen.queryByText("concluido.webp")).not.toBeInTheDocument();
    expect(
      screen.getByRole("article", { name: "capa.webp" }),
    ).toBeInTheDocument();
  });
});
