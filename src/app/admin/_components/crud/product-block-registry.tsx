"use client";

import { BlockTextEditor } from "@/components/editor/block-text/block-text-editor";
import { YouTubeEmbed } from "@/components/ui/youtube-embed";
import { getYouTubeEmbedUrl, toSafeLinkUrl } from "@/lib/utils/product";
import { Box, Code, FileText, ImageIcon, Images, Video } from "lucide-react";
import type { BlockRegistry } from "./block-manager";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminTextarea } from "./admin-input";
import { AdminTextEditor } from "./admin-text-editor";
import { HtmlBlockPreview } from "./html-block-preview";
import { ImageGuidance } from "./image-guidance";
import { LibraryAssetPicker } from "./library-asset-picker";
import { useId } from "react";
import {
  readLibraryAssetRef,
  writeLibraryAssetRef,
  type LibraryAssetRef,
  type LibraryPickedAsset,
} from "./library-asset-ref";

const fieldLabel = "mb-1 block text-xs font-medium text-muted-foreground";

function str(data: Record<string, unknown>, key: string): string {
  return typeof data[key] === "string" ? (data[key] as string) : "";
}

type ProductImageBlockAsset = LibraryAssetRef;
type Model3DFileAsset = LibraryAssetRef;
type Model3DBackgroundAsset = LibraryAssetRef;
type GalleryImageAsset = LibraryPickedAsset;

const IMAGE_BLOCK_ASSET_KEYS = {
  libraryIdKey: "library_id",
  fileUrlKey: "file_url",
} as const;
const MODEL3D_FILE_KEYS = {
  libraryIdKey: "modelFile",
  fileUrlKey: "file_url",
} as const;
const MODEL3D_BACKGROUND_KEYS = {
  libraryIdKey: "backgroundImage",
  fileUrlKey: "backgroundImageUrl",
} as const;

/** Shared optional title + description fields (IMAGE, VIDEO, GALLERY). */
function HeadingFields({
  data,
  onChange,
}: {
  data: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <>
      <div>
        <label htmlFor={titleId} className={fieldLabel}>
          Título (opcional)
        </label>
        <Input
          id={titleId}
          value={str(data, "title")}
          onChange={(e) => onChange({ ...data, title: e.target.value })}
          placeholder="Título do bloco"
        />
      </div>
      <div>
        <label htmlFor={descriptionId} className={fieldLabel}>
          Descrição (opcional)
        </label>
        <AdminTextarea
          id={descriptionId}
          rows={2}
          value={str(data, "description")}
          onChange={(e) => onChange({ ...data, description: e.target.value })}
          placeholder="Descrição do bloco"
        />
      </div>
    </>
  );
}

/** Optional link for the IMAGE block — turns the image into a link. */
function ImageLinkField({
  data,
  onChange,
}: {
  data: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
}) {
  const inputId = useId();
  const url = str(data, "url");
  const invalid = url.trim() !== "" && !toSafeLinkUrl(url);
  return (
    <div>
      <label htmlFor={inputId} className={fieldLabel}>
        Link da imagem (opcional)
      </label>
      <Input
        id={inputId}
        inputMode="url"
        value={url}
        onChange={(e) => onChange({ ...data, url: e.target.value })}
        placeholder="https://www.exemplo.com.br/pagina"
        aria-invalid={invalid}
      />
      <p
        className={
          invalid
            ? "mt-1 text-xs text-destructive"
            : "mt-1 text-xs text-muted-foreground"
        }
      >
        {invalid
          ? "URL inválida — use um endereço http(s) ou um caminho do site (ex.: /produtos)."
          : "Se preenchido, a imagem vira um link. Links externos abrem em nova aba."}
      </p>
    </div>
  );
}

/**
 * Product page-block types and their editors. Data shapes follow the ClickUp
 * data model (products.page_blocks[].data):
 *   IMAGE   { library_id, file_url?, title?, description?, alt?, url? }
 *   VIDEO   { url, title?, description? }
 *   HTML    { content }
 *   MODEL3D { modelFile, file_url?, backgroundColor, backgroundImage, backgroundImageUrl }
 *   TEXT    { content }
 *   GALLERY { images: { library_id, file_url? }[], title?, description? }
 *
 * Every block also carries an optional `data.style` object (fullWidth,
 * backgroundColor, backgroundImageUrl, customId, customCss) edited in the
 * shared "Estilização" tab. MODEL3D's backgroundColor/Image feed the 3D canvas
 * and are distinct from the universal wrapper styling.
 */
export const PRODUCT_BLOCK_REGISTRY: BlockRegistry = {
  TEXT: {
    label: "Texto / Descritiva",
    description: "Bloco de texto rico.",
    icon: FileText,
    defaultData: { content: "", title: "", align: "left" },
    Form: ({ data, onChange }) => {
      const titleId = useId();
      const alignId = useId();
      return (
        <div className="space-y-3">
          <div>
            <label htmlFor={titleId} className={fieldLabel}>
              Título (opcional)
            </label>
            <Input
              id={titleId}
              value={str(data, "title")}
              onChange={(e) => onChange({ ...data, title: e.target.value })}
              placeholder="Título do bloco"
            />
          </div>
          <div>
            <p className={fieldLabel}>Conteúdo</p>
            <BlockTextEditor
              initialContent={str(data, "content")}
              label="Conteúdo"
              onChange={(html) => onChange({ ...data, content: html })}
            />
          </div>
          <div>
            <label htmlFor={alignId} className={fieldLabel}>
              Alinhamento
            </label>
            <Select
              value={str(data, "align") || "left"}
              onValueChange={(value) =>
                onChange({ ...data, align: value ?? "left" })
              }
            >
              <SelectTrigger id={alignId} className="w-full">
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Esquerda</SelectItem>
                <SelectItem value="center">Centro</SelectItem>
                <SelectItem value="right">Direita</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );
    },
  },
  IMAGE: {
    label: "Imagem",
    description: "Imagem que ocupa a largura ou lateral do layout.",
    icon: ImageIcon,
    defaultData: {
      library_id: "",
      file_url: "",
      title: "",
      description: "",
      layout: "full",
    },
    Form: ({ data, onChange }) => {
      const layoutId = useId();
      const altId = useId();
      return (
        <div className="space-y-3">
          <div>
            <label htmlFor={layoutId} className={fieldLabel}>
              Layout
            </label>
            <Select
              value={str(data, "layout") || "full"}
              onValueChange={(value) =>
                onChange({ ...data, layout: value ?? "full" })
              }
            >
              <SelectTrigger id={layoutId} className="w-full">
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="full">Imagem Full</SelectItem>
                <SelectItem value="side">Imagem Side</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <HeadingFields data={data} onChange={onChange} />
          <ImageGuidance
            variant={str(data, "layout") === "side" ? "side" : "full"}
          />
          <LibraryAssetPicker
            type="IMAGE"
            variant="image"
            hint={
              str(data, "layout") === "side"
                ? "Imagem 4:3 ou 1:1; o layout mantém a proporção. Margem extra: 0%."
                : "Imagem horizontal 16:9, ideal 1920 × 1080 px; o layout mantém a proporção. Margem extra: 0%."
            }
            value={
              readLibraryAssetRef(
                data,
                IMAGE_BLOCK_ASSET_KEYS,
              ) satisfies ProductImageBlockAsset
            }
            onChange={(a) =>
              onChange(writeLibraryAssetRef(data, IMAGE_BLOCK_ASSET_KEYS, a))
            }
          />
          <div>
            <label htmlFor={altId} className={fieldLabel}>
              Texto alternativo (acessibilidade)
            </label>
            <Input
              id={altId}
              value={str(data, "alt")}
              onChange={(e) => onChange({ ...data, alt: e.target.value })}
              placeholder="Descreva a imagem para leitores de tela"
            />
          </div>
          <ImageLinkField data={data} onChange={onChange} />
        </div>
      );
    },
  },
  VIDEO: {
    label: "Vídeo",
    description: "Exibe um vídeo incorporado por link (youtube / vimeo).",
    icon: Video,
    defaultData: { url: "", title: "", description: "" },
    Form: ({ data, onChange }) => {
      const urlId = useId();
      return (
        <div className="space-y-3">
          <HeadingFields data={data} onChange={onChange} />
          <div>
            <label htmlFor={urlId} className={fieldLabel}>
              URL do vídeo (YouTube)
            </label>
            <Input
              id={urlId}
              value={str(data, "url")}
              onChange={(e) => onChange({ ...data, url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          {getYouTubeEmbedUrl(str(data, "url")) ? (
            <div>
              <p className={fieldLabel}>Pré-visualização</p>
              <YouTubeEmbed url={str(data, "url")} />
            </div>
          ) : null}
        </div>
      );
    },
  },
  HTML: {
    label: "Seção livre (HTML)",
    description: "Permite inserir um conteúdo HTML personalizado.",
    icon: Code,
    defaultData: { content: "" },
    Form: ({ data, onChange }) => (
      <div className="space-y-2">
        <AdminTextEditor
          value={str(data, "content")}
          onChange={(v) => onChange({ ...data, content: v })}
          placeholder="<section>...</section>"
          rows={10}
          monospace
          renderPreview={(html) => <HtmlBlockPreview html={html} />}
        />
        <p className="text-xs text-muted-foreground">
          Apenas HTML + CSS seguro. Animações CSS (<code>@keyframes</code>,{" "}
          <code>transition</code>) funcionam, inclusive em{" "}
          <code>&lt;style&gt;</code>. Scripts (<code>&lt;script&gt;</code>),
          JavaScript e eventos inline (<code>onclick</code>, <code>onload</code>
          …) são removidos por segurança.
        </p>
      </div>
    ),
  },
  MODEL3D: {
    label: "Arquivo 3D",
    description: "Exibe um modelo 3d interativo (.glb / .gltf).",
    icon: Box,
    defaultData: {
      modelFile: "",
      file_url: "",
      backgroundColor: "",
      backgroundImage: "",
      backgroundImageUrl: "",
    },
    Form: ({ data, onChange }) => {
      const backgroundColorId = useId();
      return (
        <div className="space-y-3">
          <LibraryAssetPicker
            type="MODEL3D"
            variant="file"
            accept=".glb,model/gltf-binary"
            hint="Modelo 3D em .glb (até 100 MB). Verifique se o arquivo abre corretamente antes de publicar."
            value={
              readLibraryAssetRef(
                data,
                MODEL3D_FILE_KEYS,
              ) satisfies Model3DFileAsset
            }
            onChange={(a) =>
              onChange(writeLibraryAssetRef(data, MODEL3D_FILE_KEYS, a))
            }
          />
          <div>
            <label htmlFor={backgroundColorId} className={fieldLabel}>
              Cor de fundo (opcional)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Selecionar cor de fundo"
                value={str(data, "backgroundColor") || "#121212"}
                onChange={(e) =>
                  onChange({ ...data, backgroundColor: e.target.value })
                }
                className="h-9 w-10 shrink-0 cursor-pointer rounded border border-border bg-card"
              />
              <Input
                id={backgroundColorId}
                value={str(data, "backgroundColor")}
                onChange={(e) =>
                  onChange({ ...data, backgroundColor: e.target.value })
                }
                placeholder="#121212"
              />
            </div>
          </div>
          <div>
            <LibraryAssetPicker
              label="Imagem de fundo (opcional)"
              type="IMAGE"
              variant="image"
              hint="Fundo 16:9. O visualizador preserva essa proporção; margem extra: 0%."
              value={
                readLibraryAssetRef(
                  data,
                  MODEL3D_BACKGROUND_KEYS,
                ) satisfies Model3DBackgroundAsset
              }
              onChange={(a) =>
                onChange(writeLibraryAssetRef(data, MODEL3D_BACKGROUND_KEYS, a))
              }
            />
          </div>
        </div>
      );
    },
  },
  GALLERY: {
    label: "Galeria",
    description: "Várias imagens.",
    icon: Images,
    hideFromMenu: true,
    defaultData: { images: [], title: "", description: "" },
    Form: ({ data, onChange }) => {
      const images = Array.isArray(data.images)
        ? (data.images as GalleryImageAsset[])
        : [];
      return (
        <div className="space-y-2">
          <HeadingFields data={data} onChange={onChange} />
          {images.map((img, i) => (
            <LibraryAssetPicker
              key={i}
              type="IMAGE"
              variant="image"
              hint="Miniatura 1:1, com cantos arredondados. Reserve 8% de cada borda."
              value={img}
              onChange={(a) => {
                const next = [...images];
                if (a)
                  next[i] = { library_id: a.library_id, file_url: a.file_url };
                else next.splice(i, 1);
                onChange({ ...data, images: next });
              }}
            />
          ))}
          <LibraryAssetPicker
            type="IMAGE"
            variant="image"
            value={null}
            hint="Miniatura 1:1, com cantos arredondados. Reserve 8% de cada borda."
            onChange={(a) => {
              if (a)
                onChange({
                  ...data,
                  images: [
                    ...images,
                    { library_id: a.library_id, file_url: a.file_url },
                  ],
                });
            }}
          />
        </div>
      );
    },
  },
};
