import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LibraryAssetType } from "@/api/stetsom/model";
import { AssetTypeIcon } from "./asset-type-icon";

describe("AssetTypeIcon", () => {
  it.each([
    [LibraryAssetType.MODEL3D, "lucide-box"],
    [LibraryAssetType.IMAGE, "lucide-image"],
    [LibraryAssetType.FEATURED_PRODUCT_COVER, "lucide-image"],
    [LibraryAssetType.CDS_AND_PHOTOS, "lucide-image"],
    [LibraryAssetType.WALLPAPERS_AND_BANNERS, "lucide-image"],
    [LibraryAssetType.LOGOS, "lucide-image"],
    [LibraryAssetType.CATEGORY_ICON, "lucide-shapes"],
    [LibraryAssetType.IMAGE_PACK, "lucide-package"],
    [LibraryAssetType.VIDEO, "lucide-video"],
    [LibraryAssetType.MANUAL, "lucide-book-open"],
    [LibraryAssetType.CATALOG, "lucide-book-text"],
    [LibraryAssetType.CERTIFICATE, "lucide-award"],
    [LibraryAssetType.OTHER, "lucide-file-text"],
  ])("maps %s to its matching icon", (type, iconClass) => {
    const { container } = render(
      <AssetTypeIcon type={type} className="asset-icon" />,
    );
    expect(container.querySelector(`.${iconClass}`)).toHaveClass("asset-icon");
  });
});
