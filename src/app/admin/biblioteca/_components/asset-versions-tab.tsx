"use client";

import { deleteApiLibraryIdVersionsVersionId } from "@/api/stetsom";
import type { AssetVersion, LibraryAsset } from "@/api/stetsom/model";
import { LibraryAssetType } from "@/api/stetsom/model";
import { Button } from "@/components/ui/button";
import { CMS_IMAGE_ACCEPT } from "@/lib/cms/constants";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { useLibraryUpload } from "@/hooks/use-upload";
import { cn } from "@/lib/utils";
import { Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes, formatDate } from "./lib";
import { useAdminTimeZone } from "@/lib/admin-datetime";

const IMAGE_ASSET_TYPES = new Set<LibraryAssetType>([
  LibraryAssetType.IMAGE,
  LibraryAssetType.CATEGORY_ICON,
  LibraryAssetType.FEATURED_PRODUCT_COVER,
  LibraryAssetType.CDS_AND_PHOTOS,
  LibraryAssetType.WALLPAPERS_AND_BANNERS,
  LibraryAssetType.LOGOS,
]);

function versionAccept(type: LibraryAssetType): string {
  if (IMAGE_ASSET_TYPES.has(type)) return CMS_IMAGE_ACCEPT;
  switch (type) {
    case LibraryAssetType.VIDEO:
      return "video/mp4,video/webm";
    case LibraryAssetType.MODEL3D:
      return "model/gltf-binary,model/gltf+json,.glb,.gltf";
    case LibraryAssetType.IMAGE_PACK:
      return "application/zip,application/x-zip-compressed,.zip";
    case LibraryAssetType.PDF:
    case LibraryAssetType.MANUAL:
    case LibraryAssetType.CATALOG:
    case LibraryAssetType.CERTIFICATE:
      return "application/pdf";
    case LibraryAssetType.OTHER:
      return ".doc,.docx,.xls,.xlsx,.txt,.csv";
    default:
      return CMS_IMAGE_ACCEPT;
  }
}

interface AssetVersionsTabProps {
  asset: LibraryAsset;
  /** Called after a new version is registered or removed so the parent refreshes. */
  onUploaded: () => void;
}

/**
 * Version history, a "new version" uploader, and per-version deletion.
 *
 * There is no API to promote an older version, so the list only marks which one
 * is current. The current version cannot be deleted — sending a new one is how
 * it gets superseded.
 */
export function AssetVersionsTab({ asset, onUploaded }: AssetVersionsTabProps) {
  const timeZone = useAdminTimeZone();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const { uploadVersion } = useLibraryUpload();
  const toast = useAdminToast();

  async function handleDelete(versionId: string) {
    setRemoving(versionId);
    try {
      await deleteApiLibraryIdVersionsVersionId(asset.id, versionId);
      toast.success("Versão removida");
      onUploaded();
    } catch (e) {
      toast.apiError(e, "Não foi possível remover a versão");
    } finally {
      setRemoving(null);
    }
  }

  // Newest first, keeping the original 1-based version number for the label.
  const ordered = asset.versions
    .map((version, index) => ({ version, number: index + 1 }))
    .reverse();

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const ok = await uploadVersion(asset.id, file);
      if (ok) onUploaded();
    } catch {
      // Error toast is handled by useUploadVersion
    } finally {
      setBusy(false);
    }
  }

  function isCurrent(version: AssetVersion) {
    return version.version_id === asset.current_version_id;
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2">
        {ordered.map(({ version, number }) => (
          <li
            key={version.version_id}
            className={cn(
              "flex items-center justify-between gap-3 rounded-lg border px-3 py-2",
              isCurrent(version) && "border-primary/40 bg-primary/5",
            )}
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                v{number}
                {isCurrent(version) && (
                  <span className="rounded bg-primary px-1.5 py-0.5 text-2xs font-semibold text-primary-foreground">
                    Atual
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatDate(version.created_at, timeZone)} ·{" "}
                {formatBytes(version.size_bytes)}
                {version.width && version.height
                  ? ` · ${version.width}×${version.height}`
                  : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <a
                href={version.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-primary hover:underline"
              >
                Abrir
              </a>
              {!isCurrent(version) && asset.versions.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remover versão ${number}`}
                  disabled={removing === version.version_id}
                  onClick={() => handleDelete(version.version_id)}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloud />
          {busy ? "Enviando nova versão…" : "Enviar nova versão"}
        </Button>
        {IMAGE_ASSET_TYPES.has(asset.type) ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Mantenha a proporção e o enquadramento da imagem atual. Tamanho
            máximo: 10 MB.
          </p>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept={versionAccept(asset.type)}
          hidden
          onChange={handleFile}
        />
      </div>
    </div>
  );
}
