import type { LibraryAsset } from "@/api/stetsom/model";
import { LibraryAssetType } from "@/api/stetsom/model";
import { CMS_IMAGE_ACCEPT } from "@/lib/cms/constants";
import { formatAdminInstant } from "@/lib/admin-datetime";
import {
  BadgeCheck,
  Box,
  FileArchive,
  FileQuestion,
  FileText,
  Images,
  LibraryBig,
  Paperclip,
  Shapes,
  Video,
  type LucideIcon,
} from "lucide-react";

export type Tab =
  | "photos"
  | "videos"
  | "3d-models"
  | "manuals"
  | "catalogs"
  | "certificates"
  | "image-packs"
  | "category-icons"
  | "featured-product-covers"
  | "others"
  | "unsorted-pdfs"
  | "cds-and-photos"
  | "wallpapers-and-banners"
  | "logos";
export type ViewMode = "grid" | "table";

/** Items per page. Numbered pagination lives at the bottom of the scroll area. */
export const PAGE_SIZE = 24;

export interface TabConfig {
  accept: string;
  uploadLabel: string;
  emptyLabel: string;
  emptyDescription: string;
  emptyIcon: LucideIcon;
  searchPlaceholder: string;
  libraryType: LibraryAssetType;
  /** False for shelves that only hold files classified elsewhere. */
  canUpload?: boolean;
}

const IMAGE_ACCEPT = CMS_IMAGE_ACCEPT;
const PDF_ACCEPT = "application/pdf";
/** Office and plain-text documents — mirrors the OTHER mimes allowed by the API. */
const DOCUMENT_ACCEPT = [
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
  ".doc,.docx,.xls,.xlsx,.txt,.csv",
].join(",");

export const UPLOAD_CONFIG: Record<Tab, TabConfig> = {
  photos: {
    accept: IMAGE_ACCEPT,
    uploadLabel: "Enviar imagens",
    emptyLabel: "Nenhuma foto encontrada.",
    emptyDescription: "Envie fotos para reutilizá-las em produtos e páginas.",
    emptyIcon: Images,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.IMAGE,
  },
  videos: {
    accept: "video/mp4,video/webm",
    uploadLabel: "Enviar vídeos",
    emptyLabel: "Nenhum vídeo encontrado.",
    emptyDescription: "Envie vídeos para enriquecer produtos e páginas.",
    emptyIcon: Video,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.VIDEO,
  },
  "3d-models": {
    accept: "model/gltf-binary,model/gltf+json,.glb,.gltf",
    uploadLabel: "Enviar modelos 3D",
    emptyLabel: "Nenhum modelo 3D encontrado.",
    emptyDescription:
      "Envie modelos 3D para apresentar os produtos em detalhes.",
    emptyIcon: Box,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.MODEL3D,
  },
  manuals: {
    accept: PDF_ACCEPT,
    uploadLabel: "Enviar manuais",
    emptyLabel: "Nenhum manual encontrado.",
    emptyDescription: "Envie manuais para disponibilizá-los aos clientes.",
    emptyIcon: FileText,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.MANUAL,
  },
  catalogs: {
    accept: PDF_ACCEPT,
    uploadLabel: "Enviar catálogos",
    emptyLabel: "Nenhum catálogo encontrado.",
    emptyDescription: "Envie catálogos para centralizar os materiais da marca.",
    emptyIcon: LibraryBig,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.CATALOG,
  },
  certificates: {
    accept: PDF_ACCEPT,
    uploadLabel: "Enviar certificados",
    emptyLabel: "Nenhum certificado encontrado.",
    emptyDescription:
      "Envie certificados para manter a documentação acessível.",
    emptyIcon: BadgeCheck,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.CERTIFICATE,
  },
  "image-packs": {
    accept: "application/zip,application/x-zip-compressed,.zip",
    uploadLabel: "Enviar packs",
    emptyLabel: "Nenhum pack de imagens encontrado.",
    emptyDescription:
      "Envie packs para reunir imagens relacionadas em um arquivo.",
    emptyIcon: FileArchive,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.IMAGE_PACK,
  },
  "featured-product-covers": {
    accept: IMAGE_ACCEPT,
    uploadLabel: "Enviar minicapas",
    emptyLabel: "Nenhuma minicapa encontrada.",
    emptyDescription: "Envie imagens para os destaques da Home.",
    emptyIcon: Images,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.FEATURED_PRODUCT_COVER,
  },
  "category-icons": {
    accept: IMAGE_ACCEPT,
    uploadLabel: "Enviar ícones",
    emptyLabel: "Nenhum ícone de categoria encontrado.",
    emptyDescription:
      "Envie ícones para identificar as categorias do catálogo.",
    emptyIcon: Shapes,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.CATEGORY_ICON,
  },
  others: {
    accept: DOCUMENT_ACCEPT,
    uploadLabel: "Enviar documentos",
    emptyLabel: "Nenhum documento encontrado.",
    emptyDescription:
      "Envie documentos para vinculá-los nas páginas legais e institucionais.",
    emptyIcon: Paperclip,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.OTHER,
  },
  // Legacy imports and uploads with no shelf land here as `PDF`; editors move
  // them to Manuais, Catálogos or Certificados from the edit dialog.
  "unsorted-pdfs": {
    accept: PDF_ACCEPT,
    uploadLabel: "Enviar PDFs",
    emptyLabel: "Nenhum PDF sem categoria.",
    emptyDescription:
      "Todos os PDFs estão em Manuais, Catálogos ou Certificados.",
    emptyIcon: FileQuestion,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.PDF,
    canUpload: false,
  },
  "cds-and-photos": {
    accept: IMAGE_ACCEPT,
    uploadLabel: "Enviar CDs e fotos",
    emptyLabel: "Nenhum CD ou foto encontrado.",
    emptyDescription: "Envie materiais de CDs e fotos de produtos.",
    emptyIcon: Images,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.CDS_AND_PHOTOS,
  },
  "wallpapers-and-banners": {
    accept: IMAGE_ACCEPT,
    uploadLabel: "Enviar wallpapers e banners",
    emptyLabel: "Nenhum wallpaper ou banner encontrado.",
    emptyDescription: "Envie materiais visuais para os produtos.",
    emptyIcon: Images,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.WALLPAPERS_AND_BANNERS,
  },
  logos: {
    accept: IMAGE_ACCEPT,
    uploadLabel: "Enviar logos",
    emptyLabel: "Nenhum logo encontrado.",
    emptyDescription: "Envie logos oficiais para download.",
    emptyIcon: Shapes,
    searchPlaceholder: "Buscar por nome",
    libraryType: LibraryAssetType.LOGOS,
  },
};

export const UPLOAD_CATEGORY_OPTIONS: Array<{
  value: LibraryAssetType;
  label: string;
}> = [
  { value: LibraryAssetType.IMAGE, label: "Fotos" },
  { value: LibraryAssetType.VIDEO, label: "Vídeos" },
  { value: LibraryAssetType.MODEL3D, label: "Arquivos 3D" },
  { value: LibraryAssetType.MANUAL, label: "Manuais" },
  { value: LibraryAssetType.CATALOG, label: "Catálogos" },
  { value: LibraryAssetType.CERTIFICATE, label: "Certificados" },
  { value: LibraryAssetType.IMAGE_PACK, label: "Packs de imagem" },
  { value: LibraryAssetType.CATEGORY_ICON, label: "Ícones de categoria" },
  {
    value: LibraryAssetType.FEATURED_PRODUCT_COVER,
    label: "Minicapas de destaque",
  },
  { value: LibraryAssetType.CDS_AND_PHOTOS, label: "CDs e fotos" },
  {
    value: LibraryAssetType.WALLPAPERS_AND_BANNERS,
    label: "Wallpapers e banners",
  },
  { value: LibraryAssetType.LOGOS, label: "Logos" },
  { value: LibraryAssetType.OTHER, label: "Outros" },
];

export function allowedUploadCategories(file: File): LibraryAssetType[] {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (mime.startsWith("image/"))
    return [
      LibraryAssetType.IMAGE,
      LibraryAssetType.CATEGORY_ICON,
      LibraryAssetType.FEATURED_PRODUCT_COVER,
      LibraryAssetType.CDS_AND_PHOTOS,
      LibraryAssetType.WALLPAPERS_AND_BANNERS,
      LibraryAssetType.LOGOS,
    ];
  if (mime === "video/mp4" || mime === "video/webm")
    return [LibraryAssetType.VIDEO];
  if (mime === "application/pdf")
    return [
      LibraryAssetType.MANUAL,
      LibraryAssetType.CATALOG,
      LibraryAssetType.CERTIFICATE,
    ];
  if (
    mime === "application/zip" ||
    mime === "application/x-zip-compressed" ||
    name.endsWith(".zip")
  )
    return [LibraryAssetType.IMAGE_PACK];
  if (
    mime === "model/gltf-binary" ||
    mime === "model/gltf+json" ||
    name.endsWith(".glb") ||
    name.endsWith(".gltf")
  )
    return [LibraryAssetType.MODEL3D];
  return [LibraryAssetType.OTHER];
}

export function inferUploadCategory(
  file: File,
  preferred?: LibraryAssetType,
): LibraryAssetType {
  const allowed = allowedUploadCategories(file);
  return preferred && allowed.includes(preferred)
    ? preferred
    : (allowed[0] ?? LibraryAssetType.OTHER);
}

/** The PDF shelves an asset can move between (mirrors the API rule). */
export const PDF_SHELF_OPTIONS: { value: LibraryAssetType; label: string }[] = [
  { value: LibraryAssetType.MANUAL, label: "Manual" },
  { value: LibraryAssetType.CATALOG, label: "Catálogo" },
  { value: LibraryAssetType.CERTIFICATE, label: "Certificado" },
  { value: LibraryAssetType.PDF, label: "Sem categoria" },
];

export function isPdfShelf(type: LibraryAssetType): boolean {
  return PDF_SHELF_OPTIONS.some((option) => option.value === type);
}

// ── Version helpers ──────────────────────────────────────────────────────────

export function getCurrentVersion(asset: LibraryAsset) {
  return (
    asset.versions.find((v) => v.version_id === asset.current_version_id) ??
    asset.versions[0]
  );
}

export function getCurrentVersionUrl(asset: LibraryAsset): string {
  return getCurrentVersion(asset)?.file_url ?? "";
}

export function getCurrentVersionSize(asset: LibraryAsset): number {
  return getCurrentVersion(asset)?.size_bytes ?? 0;
}

export function getCurrentVersionDims(asset: LibraryAsset): string | null {
  const v = getCurrentVersion(asset);
  return v?.width && v?.height ? `${v.width}×${v.height}` : null;
}

// ── Formatting ───────────────────────────────────────────────────────────────

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function formatDate(
  iso: string,
  timeZone = "America/Sao_Paulo",
): string {
  return formatAdminInstant(iso, timeZone, { dateStyle: "short" });
}

export function assetAltText(asset: LibraryAsset): string {
  return asset.alt?.pt?.trim() || asset.alt?.en?.trim() || asset.filename;
}

// ── Type helpers ─────────────────────────────────────────────────────────────

export function isImageAsset(asset: LibraryAsset): boolean {
  return (
    asset.type === LibraryAssetType.IMAGE ||
    asset.type === LibraryAssetType.CATEGORY_ICON ||
    asset.type === LibraryAssetType.FEATURED_PRODUCT_COVER ||
    asset.type === LibraryAssetType.CDS_AND_PHOTOS ||
    asset.type === LibraryAssetType.WALLPAPERS_AND_BANNERS ||
    asset.type === LibraryAssetType.LOGOS
  );
}
