"use client";

import { useGetApiLibrary, useGetApiLibraryId } from "@/api/stetsom";
import type { GetApiLibraryType, LibraryAsset } from "@/api/stetsom/model";
import { useLibraryUpload } from "@/hooks/use-upload";
import { CMS_IMAGE_ACCEPT, CMS_UPLOAD_MAX_SIZES } from "@/lib/cms/constants";
import { cn } from "@/lib/utils";
import { FileText, ImageIcon, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { AdminFileUpload } from "./admin-file-upload";
import { AdminActionDialog } from "./admin-action-dialog";
import { AdminLabel } from "./admin-input";
import { AdminPagination } from "./admin-pagination";
import { AdminSearchInput } from "./admin-search-input";
import { AdminFieldError } from "./admin-field-error";
import {
  currentAssetUrl,
  type LibraryAssetRef,
  type LibraryPickedAsset,
} from "./library-asset-ref";

interface LibraryAssetPickerProps {
  label?: string;
  /** Currently selected asset (preview only needs the URL). */
  value?: LibraryAssetRef | null;
  onChange: (asset: LibraryPickedAsset | null) => void;
  /** Library type filter + presign scope hint. */
  type?: GetApiLibraryType;
  /** Types the library tab lists; defaults to `type`. Uploads still use `type`. */
  listTypes?: GetApiLibraryType[];
  /** "image" shows a thumbnail; "file" shows a filename row. */
  variant?: "image" | "file";
  /** Fit for the selected image preview. */
  previewFit?: "cover" | "contain";
  /** Optional size or shape override for the selected image preview. */
  previewClassName?: string;
  /** Background behind image previews, useful for transparent light logos. */
  previewBackgroundClassName?: string;
  /** Visual fallback shown while no image has been selected. */
  fallbackPreview?: React.ReactNode;
  fallbackDescription?: string;
  accept?: string;
  /** Guidance shown under the picker and in the upload dropzone (e.g. recommended size). */
  hint?: string;
  className?: string;
  error?: string;
  errorId?: string;
  fieldPath?: string;
}

export function LibraryAssetPicker({
  label,
  value,
  onChange,
  type = "IMAGE",
  listTypes,
  accept = CMS_IMAGE_ACCEPT,
  variant = "image",
  previewFit = "cover",
  previewClassName,
  previewBackgroundClassName,
  fallbackPreview,
  fallbackDescription = "Ícone padrão exibido no site até uma imagem ser escolhida.",
  hint,
  className,
  error,
  errorId,
  fieldPath,
}: LibraryAssetPickerProps) {
  const [open, setOpen] = useState(false);

  // Resolve by ID whenever available so a newer library version takes
  // precedence over a URL retained for compatibility with older renderers.
  const needsResolve = Boolean(value?.library_id);
  const { data: resolvedAsset, isLoading: isResolving } = useGetApiLibraryId(
    value?.library_id ?? "",
    { query: { enabled: needsResolve } },
  );
  const previewUrl =
    (resolvedAsset ? currentAssetUrl(resolvedAsset) : "") ||
    value?.file_url ||
    "";

  return (
    <div className={className}>
      {label && <AdminLabel>{label}</AdminLabel>}

      {previewUrl ? (
        <div
          className="flex items-center gap-3 rounded-md border border-border bg-card p-2"
          data-field-path={fieldPath}
          aria-invalid={error ? true : undefined}
        >
          {variant === "image" ? (
            <div
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded bg-muted",
                previewClassName,
                previewBackgroundClassName,
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className={cn(
                  "h-full w-full",
                  previewFit === "contain" ? "object-contain" : "object-cover",
                )}
              />
            </div>
          ) : (
            <FileText className="size-6 shrink-0 text-muted-foreground" />
          )}
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
            {previewUrl.split("/").pop()}
          </span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 rounded border border-border px-2 py-1 text-xs font-medium hover:bg-muted"
          >
            Trocar
          </button>
          <button
            type="button"
            aria-label="Remover"
            onClick={() => onChange(null)}
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ) : needsResolve && isResolving ? (
        <div className="flex items-center gap-3 rounded-md border border-border bg-card p-2">
          <div className="size-16 shrink-0 animate-pulse rounded bg-muted" />
          <div className="h-3 w-24 animate-pulse rounded bg-muted" />
        </div>
      ) : (
        <button
          type="button"
          data-field-path={fieldPath}
          onClick={() => setOpen(true)}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border bg-card py-6 text-sm text-muted-foreground hover:border-primary hover:text-foreground",
            fallbackPreview && "justify-start gap-3 p-3 text-left",
          )}
        >
          {fallbackPreview ? (
            <span
              className={cn(
                "flex size-16 shrink-0 items-center justify-center rounded bg-muted",
                previewClassName,
                previewBackgroundClassName,
              )}
            >
              {fallbackPreview}
            </span>
          ) : variant === "image" ? (
            <ImageIcon className="size-5" />
          ) : (
            <Upload className="size-5" />
          )}
          <span className="flex flex-col gap-1">
            <span>Selecionar {variant === "image" ? "imagem" : "arquivo"}</span>
            {fallbackPreview ? (
              <span className="text-xs text-muted-foreground">
                {fallbackDescription}
              </span>
            ) : null}
          </span>
        </button>
      )}

      {needsResolve && !isResolving && !previewUrl && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="mt-1 text-xs text-destructive hover:underline"
        >
          Remover arquivo indisponível
        </button>
      )}
      <p className="mt-1.5 text-xs text-muted-foreground">
        {withUploadLimit(hint, type)}
      </p>
      <AdminFieldError id={errorId} message={error} />

      {open && (
        <LibraryPickerModal
          type={type}
          listTypes={listTypes}
          accept={accept}
          hint={hint}
          onClose={() => setOpen(false)}
          onPick={(asset) => {
            onChange(asset);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

/**
 * The "gallery wizard" modal: browse/search existing library assets or upload a
 * new one, then pick it. Reused by the product gallery and file steps.
 */
const PICKER_PAGE_SIZE = 24;

function uploadLimit(type: GetApiLibraryType): string {
  switch (type) {
    case "IMAGE":
    case "CATEGORY_ICON":
    case "FEATURED_PRODUCT_COVER":
    case "CDS_AND_PHOTOS":
    case "WALLPAPERS_AND_BANNERS":
    case "LOGOS":
      return `${CMS_UPLOAD_MAX_SIZES.IMAGE / 1048576} MB`;
    case "VIDEO":
      return `${CMS_UPLOAD_MAX_SIZES.VIDEO / 1048576} MB`;
    case "MODEL3D":
      return `${CMS_UPLOAD_MAX_SIZES.MODEL3D / 1048576} MB`;
    case "IMAGE_PACK":
      return `${CMS_UPLOAD_MAX_SIZES.IMAGE_PACK / 1048576} MB`;
    case "OTHER":
      return `${CMS_UPLOAD_MAX_SIZES.OTHER / 1048576} MB`;
    case "PDF":
    case "MANUAL":
    case "CATALOG":
    case "CERTIFICATE":
      return `${CMS_UPLOAD_MAX_SIZES.PDF / 1048576} MB`;
    default:
      return `${CMS_UPLOAD_MAX_SIZES.IMAGE / 1048576} MB`;
  }
}

function withUploadLimit(hint: string | undefined, type: GetApiLibraryType) {
  return [hint, `Tamanho máximo: ${uploadLimit(type)}.`]
    .filter(Boolean)
    .join(" ");
}

export function LibraryPickerModal({
  type,
  listTypes,
  accept = CMS_IMAGE_ACCEPT,
  hint,
  onClose,
  onPick,
}: {
  type: GetApiLibraryType;
  /** Types the library tab lists; defaults to `type`. Uploads still use `type`. */
  listTypes?: GetApiLibraryType[];
  accept?: string;
  hint?: string;
  onClose: () => void;
  onPick: (asset: LibraryPickedAsset) => void;
}) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetApiLibrary(
    {
      ...(listTypes?.length ? { types: listTypes.join(",") } : { type }),
      q: q || undefined,
      limit: PICKER_PAGE_SIZE,
      offset: (page - 1) * PICKER_PAGE_SIZE,
    },
    { query: { enabled: tab === "library" } },
  );
  const upload = useLibraryUpload();

  const assets = data?.items ?? [];
  const libraryTotal = data?.total ?? 0;

  function pickAsset(asset: LibraryAsset) {
    onPick({
      library_id: asset.id,
      file_url: currentAssetUrl(asset),
      alt: asset.alt,
      type: asset.type,
    });
  }

  // After a successful upload, surface the newly created asset for one-click pick.
  const uploaded = upload.entries
    .filter((e) => e.status === "done" && e.asset)
    .map((e) => e.asset as LibraryAsset);
  const uploadDescription = withUploadLimit(hint, type);

  return (
    <AdminActionDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen && !upload.isUploading) onClose();
      }}
      title={
        type === "CATEGORY_ICON"
          ? "Biblioteca de ícones"
          : "Biblioteca de mídia"
      }
      description={
        type === "CATEGORY_ICON"
          ? "Selecione uma imagem enviada ou envie um novo arquivo para a categoria."
          : "Selecione um asset existente ou envie um novo arquivo."
      }
      size="xl"
      showCloseButton={!upload.isUploading}
      headerContent={
        <div
          className="flex gap-1 pt-2"
          role="group"
          aria-label="Origem do asset"
        >
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setTab("library")}
              aria-pressed={tab === "library"}
              className={cn(
                "rounded px-3 py-1.5 text-sm font-medium",
                tab === "library"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Biblioteca
            </button>
            <button
              type="button"
              onClick={() => setTab("upload")}
              aria-pressed={tab === "upload"}
              className={cn(
                "rounded px-3 py-1.5 text-sm font-medium",
                tab === "upload"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Enviar novo
            </button>
          </div>
        </div>
      }
      bodyClassName="p-4 sm:p-5"
      footerStart={
        <span className="text-xs text-muted-foreground">
          {tab === "library"
            ? `${libraryTotal} ${libraryTotal === 1 ? "asset" : "assets"}`
            : upload.isUploading
              ? "Envio em andamento"
              : "Os arquivos enviados ficam disponíveis na biblioteca."}
        </span>
      }
      footerEnd={
        tab === "library" ? (
          <AdminPagination
            page={page}
            pageSize={PICKER_PAGE_SIZE}
            total={libraryTotal}
            onPageChange={setPage}
            hideCount
            className="p-0"
          />
        ) : null
      }
    >
      {tab === "library" ? (
        <>
          <AdminSearchInput
            value={q}
            onChange={(value) => {
              setQ(value);
              setPage(1);
            }}
            placeholder="Buscar na biblioteca"
            className="mb-4 max-w-72"
          />
          {isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Carregando…
            </p>
          ) : assets.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum asset encontrado.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {assets.map((asset) => (
                <AssetThumb
                  key={asset.id}
                  asset={asset}
                  onClick={() => pickAsset(asset)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <AdminFileUpload
            accept={accept}
            multiple={false}
            clearOnUpload
            description={uploadDescription}
            onUpload={(files) => void upload.upload(files, type)}
          />
          {upload.entries.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
            >
              <span className="truncate">{e.fileName}</span>
              <span className="text-xs text-muted-foreground">
                {e.status === "error" ? e.error : `${e.progress}%`}
              </span>
            </div>
          ))}
          {uploaded.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {uploaded.map((asset) => (
                <AssetThumb
                  key={asset.id}
                  asset={asset}
                  onClick={() => pickAsset(asset)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </AdminActionDialog>
  );
}

function AssetThumb({
  asset,
  onClick,
}: {
  asset: LibraryAsset;
  onClick: () => void;
}) {
  const url = currentAssetUrl(asset);
  const isImage =
    asset.type === "IMAGE" ||
    asset.type === "CATEGORY_ICON" ||
    asset.type === "FEATURED_PRODUCT_COVER" ||
    asset.type === "CDS_AND_PHOTOS" ||
    asset.type === "WALLPAPERS_AND_BANNERS" ||
    asset.type === "LOGOS";
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col gap-1 rounded-md border border-border p-1.5 text-left hover:border-primary"
    >
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded bg-muted">
        {isImage && url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-1"
          />
        ) : (
          <FileText className="size-6 text-muted-foreground" />
        )}
      </div>
      <span className="truncate text-2xs text-muted-foreground">
        {asset.filename}
      </span>
    </button>
  );
}
