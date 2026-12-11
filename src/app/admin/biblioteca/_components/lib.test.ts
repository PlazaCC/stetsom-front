import { describe, expect, it } from "vitest";
import { LibraryAssetType, type LibraryAsset } from "@/api/stetsom/model";
import {
  allowedUploadCategories,
  assetAltText,
  formatBytes,
  formatDate,
  getCurrentVersion,
  getCurrentVersionDims,
  getCurrentVersionSize,
  getCurrentVersionUrl,
  inferUploadCategory,
  isImageAsset,
  isPdfShelf,
} from "./lib";

function file(type: string, name = "upload.bin"): File {
  return { type, name } as File;
}

function asset(patch: Partial<LibraryAsset> = {}): LibraryAsset {
  return {
    id: "asset-1",
    filename: "manual.pdf",
    type: LibraryAssetType.MANUAL,
    alt: null,
    tags: [],
    redirect_paths: [],
    current_version_id: "v2",
    versions: [
      {
        version_id: "v1",
        file_url: "old.pdf",
        size_bytes: 10,
        width: 10,
        height: 20,
        created_at: "2025-01-01T00:00:00.000Z",
        created_by: "admin",
      },
      {
        version_id: "v2",
        file_url: "current.pdf",
        size_bytes: 2048,
        width: 100,
        height: 200,
        created_at: "2025-02-01T00:00:00.000Z",
        created_by: "admin",
      },
    ],
    created_at: "2025-01-01T00:00:00.000Z",
    created_by: "admin",
    deleted_at: null,
    ...patch,
  } as LibraryAsset;
}

describe("library file classification", () => {
  it("maps supported MIME types and extensions to upload shelves", () => {
    expect(allowedUploadCategories(file("IMAGE/PNG"))).toEqual([
      LibraryAssetType.IMAGE,
      LibraryAssetType.CATEGORY_ICON,
      LibraryAssetType.FEATURED_PRODUCT_COVER,
      LibraryAssetType.CDS_AND_PHOTOS,
      LibraryAssetType.WALLPAPERS_AND_BANNERS,
      LibraryAssetType.LOGOS,
    ]);
    expect(allowedUploadCategories(file("video/mp4"))).toEqual([
      LibraryAssetType.VIDEO,
    ]);
    expect(allowedUploadCategories(file("video/webm"))).toEqual([
      LibraryAssetType.VIDEO,
    ]);
    expect(allowedUploadCategories(file("application/pdf"))).toEqual([
      LibraryAssetType.MANUAL,
      LibraryAssetType.CATALOG,
      LibraryAssetType.CERTIFICATE,
    ]);
    expect(allowedUploadCategories(file("application/zip"))).toEqual([
      LibraryAssetType.IMAGE_PACK,
    ]);
    expect(
      allowedUploadCategories(file("application/octet-stream", "photos.ZIP")),
    ).toEqual([LibraryAssetType.IMAGE_PACK]);
    expect(allowedUploadCategories(file("model/gltf-binary"))).toEqual([
      LibraryAssetType.MODEL3D,
    ]);
    expect(allowedUploadCategories(file("model/gltf+json"))).toEqual([
      LibraryAssetType.MODEL3D,
    ]);
    expect(
      allowedUploadCategories(file("application/octet-stream", "model.glb")),
    ).toEqual([LibraryAssetType.MODEL3D]);
    expect(
      allowedUploadCategories(file("application/octet-stream", "model.gltf")),
    ).toEqual([LibraryAssetType.MODEL3D]);
    expect(allowedUploadCategories(file("application/octet-stream"))).toEqual([
      LibraryAssetType.OTHER,
    ]);
  });

  it("honors a preferred allowed category and falls back to the default", () => {
    expect(
      inferUploadCategory(
        file("application/pdf"),
        LibraryAssetType.CERTIFICATE,
      ),
    ).toBe(LibraryAssetType.CERTIFICATE);
    expect(
      inferUploadCategory(file("application/pdf"), LibraryAssetType.VIDEO),
    ).toBe(LibraryAssetType.MANUAL);
    expect(inferUploadCategory(file("application/octet-stream"))).toBe(
      LibraryAssetType.OTHER,
    );
  });
});

describe("library asset helpers", () => {
  it("uses the current version and safely handles missing version metadata", () => {
    const item = asset();
    expect(getCurrentVersion(item)?.version_id).toBe("v2");
    expect(getCurrentVersionUrl(item)).toBe("current.pdf");
    expect(getCurrentVersionSize(item)).toBe(2048);
    expect(getCurrentVersionDims(item)).toBe("100×200");

    const fallback = asset({ current_version_id: "missing" });
    expect(getCurrentVersion(fallback)?.version_id).toBe("v1");
    expect(getCurrentVersionDims(asset({ versions: [] }))).toBeNull();
    expect(getCurrentVersionUrl(asset({ versions: [] }))).toBe("");
    expect(getCurrentVersionSize(asset({ versions: [] }))).toBe(0);
    expect(
      getCurrentVersionDims(
        asset({
          versions: [
            {
              version_id: "v2",
              file_url: "current.pdf",
              size_bytes: 1,
              width: 0,
              height: 200,
              created_at: "2025-01-01T00:00:00.000Z",
              created_by: "admin",
            },
          ],
        }),
      ),
    ).toBeNull();
  });

  it("formats byte ranges and dates and falls back through localized alt text", () => {
    expect(formatBytes(128)).toBe("128 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1_572_864)).toBe("1.5 MB");
    expect(formatDate("not-a-date")).toBe("—");
    expect(formatDate("2025-01-01T00:00:00.000Z")).toMatch(
      /^\d{2}\/\d{2}\/\d{4}$/,
    );
    expect(assetAltText(asset({ alt: { pt: "Rótulo" } }))).toBe("Rótulo");
    expect(assetAltText(asset({ alt: { pt: "  ", en: " Label " } }))).toBe(
      "Label",
    );
    expect(assetAltText(asset())).toBe("manual.pdf");
  });

  it("classifies PDF shelves and image-like asset types", () => {
    expect(isPdfShelf(LibraryAssetType.PDF)).toBe(true);
    expect(isPdfShelf(LibraryAssetType.MANUAL)).toBe(true);
    expect(isPdfShelf(LibraryAssetType.IMAGE)).toBe(false);

    for (const type of [
      LibraryAssetType.IMAGE,
      LibraryAssetType.CATEGORY_ICON,
      LibraryAssetType.FEATURED_PRODUCT_COVER,
      LibraryAssetType.CDS_AND_PHOTOS,
      LibraryAssetType.WALLPAPERS_AND_BANNERS,
      LibraryAssetType.LOGOS,
    ]) {
      expect(isImageAsset(asset({ type }))).toBe(true);
    }
    expect(isImageAsset(asset({ type: LibraryAssetType.PDF }))).toBe(false);
  });
});
