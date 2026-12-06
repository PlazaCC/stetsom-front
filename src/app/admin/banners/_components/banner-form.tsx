"use client";

import { RichText } from "@/components/editor/block-text/rich-text";

import {
  AdminFormSection,
  AdminFormSectionContent,
  AdminFormSectionTitle,
} from "@/app/admin/_components/crud/admin-form-section";
import { AdminLabel } from "@/app/admin/_components/crud/admin-input";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminProductPicker } from "@/app/admin/_components/crud/admin-product-picker";
import { AdminReorderField } from "@/app/admin/_components/crud/admin-reorder-field";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { AvailableLocalesField } from "@/app/admin/_components/crud/available-locales-field";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { RichI18nInput } from "@/components/editor/block-text/rich-i18n-input";
import { StatusBadge } from "@/app/admin/_components/crud/status-badge";
import { Input } from "@/components/ui/input";
import { LibraryAssetPicker } from "@/app/admin/_components/crud/library-asset-picker";
import type { LibraryPickedAsset } from "@/app/admin/_components/crud/library-asset-ref";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Banner, BannerStatus, I18nString } from "@/api/stetsom/model";
import type { I18nLocale } from "@/app/admin/_components/crud/i18n-locale-tabs";
import { useGetApiLibraryId } from "@/api/stetsom";
import { currentAssetUrl } from "@/app/admin/_components/crud/library-asset-ref";
import { toApiLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";
import { CMS_IMAGE_ACCEPT } from "@/lib/cms/constants";
import { Image as ImageIcon } from "lucide-react";
import { useState } from "react";

/**
 * Banner form state - UI layer representation
 *
 * API mapping:
 * - available_locales use API locale keys
 * - library ids are the canonical image references sent to the API
 */
export interface BannerFormState {
  name: string;
  product_id: string;
  status: BannerStatus;
  title: I18nString;
  label: string;
  href: string;
  link_url: string;
  display_from: string;
  display_until: string;
  available_locales: I18nLocale[];
  desktop_image_library_id: string;
  mobile_image_library_id: string;
}

export const EMPTY_FORM_STATE: BannerFormState = {
  name: "",
  product_id: "",
  status: "ACTIVE",
  title: { pt: "" },
  label: "",
  href: "",
  link_url: "",
  display_from: "",
  display_until: "",
  available_locales: ["pt"],
  desktop_image_library_id: "",
  mobile_image_library_id: "",
};

/**
 * Recommended art sizes, derived from the home hero (`hero-carousel.tsx`): it is
 * 800px tall from `lg`, 620px from `sm`, and 520px below `sm`. The mobile art is
 * used below `xl`; at 1279x620px it loses about 32% from the top and bottom.
 */
export const BANNER_IMAGE_HINTS = {
  desktop:
    "Desktop: 1920 × 800 px (12:5). Reserve 20% de cada lateral para o cover em telas a partir de 1280 px.",
  mobile:
    "Mobile/tablet: 1080 × 1440 px (3:4). Reserve 33% acima/abaixo e 10% de cada lado. Sem ela, em celular de 320 px o desktop perde 37% de cada lateral.",
} as const;

/** ISO datetime → "YYYY-MM-DD" in local time, for `<input type="date">`. The
 *  end of the period is stored as 23:59 local, which is the next day in UTC. */
function isoToDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function bannerToFormState(b: Banner): BannerFormState {
  return {
    name: b.name,
    product_id: b.product_id ?? "",
    status: b.status,
    title: b.title ?? { pt: "" },
    label: b.label ?? "",
    href: b.href ?? "",
    link_url: b.link_url ?? "",
    display_from: isoToDateInput(b.display_from),
    display_until: isoToDateInput(b.display_until),
    available_locales: bannerLocales(b.available_locales),
    desktop_image_library_id: b.desktop_image_library_id,
    mobile_image_library_id: b.mobile_image_library_id ?? "",
  };
}

function bannerLocales(locales: string[] | undefined): I18nLocale[] {
  if (!locales?.length) return ["pt", "en", "es"];
  return [...new Set(locales.map(toApiLocale))];
}

/**
 * Label + title over the preview image, laid out like the home hero
 * (`hero-carousel.tsx`) at preview scale, in the banner's language.
 */
function BannerTextOverlay({ draft }: { draft: BannerFormState }) {
  const locale = draft.available_locales[0] ?? "pt";
  const title = draft.title[locale]?.trim() || draft.title.pt.trim();
  const label = draft.label.trim();
  if (!title && !label) return null;

  return (
    // The gradient keeps white text legible in the preview even before an
    // image is chosen.
    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-3 pt-8 pb-3">
      {label && (
        <p className="font-sans-condensed text-[10px] font-medium text-brand uppercase">
          {label}
        </p>
      )}
      {title && (
        <RichText
          content={title}
          className={cn(
            "font-sans-condensed text-base leading-none font-black text-white uppercase",
            label && "mt-1",
          )}
        />
      )}
    </div>
  );
}

function BannerImagePreview({
  libraryId,
  alt,
  className,
}: {
  libraryId: string;
  alt: string;
  className: string;
}) {
  const { data } = useGetApiLibraryId(libraryId, {
    query: { enabled: Boolean(libraryId) },
  });
  const url = data ? currentAssetUrl(data) : "";
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className={className} />
  ) : (
    <div className={className} />
  );
}

export function formatDateRange(from?: string, until?: string): string {
  if (!from && !until) return "—";
  const fmt = (s: string) =>
    new Date(s).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  if (from && until) return `${fmt(from)} – ${fmt(until)}`;
  if (from) return `A partir de ${fmt(from)}`;
  return `Até ${fmt(until!)}`;
}

interface BannerFormProps {
  draft: BannerFormState;
  isCreating: boolean;
  isSaving: boolean;
  onDraftChange: <K extends keyof BannerFormState>(
    key: K,
    value: BannerFormState[K],
  ) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
  banners?: Banner[];
  currentBannerId?: string;
  onReorderChange?: (items: Banner[]) => void;
  errors?: Record<string, string>;
  onClearError?: (path?: string) => void;
}

export function BannerForm({
  draft,
  isCreating,
  isSaving,
  onDraftChange,
  onSave,
  onCancel,
  onDelete,
  isDeleting,
  banners = [],
  currentBannerId,
  onReorderChange,
  errors = {},
  onClearError,
}: BannerFormProps) {
  const [destinationType, setDestinationType] = useState<
    "none" | "product" | "link"
  >(draft.product_id ? "product" : draft.href ? "link" : "none");

  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onBack={onCancel}
          deleteAction={
            !isCreating && onDelete
              ? {
                  label: "Excluir banner",
                  confirmTitle: `Excluir "${draft.name}"?`,
                  confirmDescription:
                    "O banner será removido permanentemente. Esta ação não pode ser desfeita.",
                  confirmLabel: "Sim, excluir",
                  onConfirm: onDelete,
                  isLoading: isDeleting,
                }
              : undefined
          }
          onPrimary={onSave}
          primaryLabel={isCreating ? "Criar banner" : "Salvar alterações"}
          isPrimaryLoading={isSaving}
        />
      }
    >
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <div className="space-y-5">
          <AdminFormSection title="Informações do banner" raw>
            <AdminFormSectionContent>
              <div>
                <AdminLabel>Nome do banner *</AdminLabel>
                <Input
                  required
                  name="name"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "banner-name-error" : undefined
                  }
                  value={draft.name}
                  onChange={(e) => {
                    onClearError?.("name");
                    onDraftChange("name", e.target.value);
                  }}
                  placeholder="Ex: ST-4000EQ — Lançamento 2026"
                />
                <AdminFieldError id="banner-name-error" message={errors.name} />
              </div>

              <div>
                <AdminLabel>Destino do banner</AdminLabel>
                <Select
                  value={destinationType}
                  onValueChange={(value) => {
                    if (value === "product") {
                      setDestinationType("product");
                      onDraftChange("href", "");
                      onClearError?.("href");
                    } else if (value === "link") {
                      setDestinationType("link");
                      onDraftChange("product_id", "");
                      onDraftChange("link_url", "");
                      onClearError?.("product_id");
                      onClearError?.("link_url");
                    } else {
                      setDestinationType("none");
                      onDraftChange("product_id", "");
                      onDraftChange("href", "");
                      onDraftChange("link_url", "");
                      onClearError?.("product_id");
                      onClearError?.("href");
                      onClearError?.("link_url");
                    }
                  }}
                >
                  <SelectTrigger
                    className="w-full"
                    data-field-path="product_id"
                    aria-invalid={errors.product_id ? true : undefined}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem link</SelectItem>
                    <SelectItem value="product">Associar produto</SelectItem>
                    <SelectItem value="link">Link personalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {destinationType === "product" ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <AdminLabel>Produto associado</AdminLabel>
                    <AdminProductPicker
                      value={draft.product_id}
                      onChange={(value) => onDraftChange("product_id", value)}
                    />
                    <AdminFieldError message={errors.product_id} />
                  </div>
                  <div>
                    <AdminLabel>Parâmetros da URL do produto</AdminLabel>
                    <Input
                      value={draft.link_url}
                      name="link_url"
                      data-field-path="link_url"
                      aria-invalid={errors.link_url ? true : undefined}
                      onChange={(e) =>
                        onDraftChange("link_url", e.target.value)
                      }
                      placeholder="?utm_source=home"
                    />
                    <AdminFieldError message={errors.link_url} />
                  </div>
                </div>
              ) : destinationType === "link" ? (
                <div>
                  <AdminLabel>Link personalizado</AdminLabel>
                  <Input
                    type="url"
                    value={draft.href}
                    name="href"
                    data-field-path="href"
                    aria-invalid={errors.href ? true : undefined}
                    onChange={(e) => onDraftChange("href", e.target.value)}
                    placeholder="https://exemplo.com/promocao"
                  />
                  <AdminFieldError message={errors.href} />
                </div>
              ) : null}

              <AvailableLocalesField
                value={draft.available_locales}
                description="Escolha em quais idiomas o banner será exibido. O título só aparece nos idiomas selecionados."
                error={errors.available_locales}
                onChange={(available_locales) => {
                  onClearError?.("available_locales");
                  onDraftChange("available_locales", available_locales);
                }}
              />

              <RichI18nInput
                variant="title"
                label="Título do banner"
                value={draft.title}
                availableLocales={draft.available_locales}
                onChange={(title) => onDraftChange("title", title)}
                fieldPath="title"
                errors={{
                  pt: errors["title.pt"],
                  en: errors["title.en"],
                  es: errors["title.es"],
                }}
                onClearError={(locale) => onClearError?.(`title.${locale}`)}
                placeholder="Texto que aparece sobre o banner"
              />

              <div
                className={cn(
                  "grid gap-4",
                  !isCreating && currentBannerId && onReorderChange
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1",
                )}
              >
                <div>
                  <AdminLabel>Etiqueta</AdminLabel>
                  <Input
                    value={draft.label}
                    onChange={(e) => onDraftChange("label", e.target.value)}
                    placeholder="Ex: LANÇAMENTO"
                  />
                </div>
                {!isCreating && currentBannerId && onReorderChange ? (
                  <AdminReorderField
                    label="Posição no carrossel"
                    description="Define a ordem de exibição na página inicial."
                    dialogTitle="Alterar posição do banner"
                    items={banners}
                    currentItemId={currentBannerId}
                    getId={(banner) => banner.id}
                    onChange={onReorderChange}
                    renderItem={(banner, { isCurrent }) => (
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                          {banner.desktop_image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={banner.desktop_image_url}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="size-4 text-muted-foreground/40" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {isCurrent && draft.name.trim()
                              ? draft.name
                              : banner.name}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <StatusBadge status={banner.status} />
                            {isCurrent ? (
                              <span className="text-xs font-medium text-primary">
                                Banner atual
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    )}
                  />
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <AdminLabel>Status</AdminLabel>
                  <Select
                    value={draft.status}
                    onValueChange={(value) => {
                      if (value) onDraftChange("status", value as BannerStatus);
                      if (value && value !== "SCHEDULED") {
                        onDraftChange("display_from", "");
                        onDraftChange("display_until", "");
                        onClearError?.("display_from");
                        onClearError?.("display_until");
                      }
                    }}
                  >
                    <SelectTrigger
                      className="w-full"
                      data-field-path="status"
                      aria-invalid={errors.status ? true : undefined}
                    >
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Ativo</SelectItem>
                      <SelectItem value="INACTIVE">Inativo</SelectItem>
                      <SelectItem value="SCHEDULED">Agendado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </AdminFormSectionContent>

            {draft.status === "SCHEDULED" && (
              <>
                <AdminFormSectionTitle
                  title="Período de exibição"
                  description="Deixe em branco para exibir indefinidamente."
                  className="border-t"
                />
                <AdminFormSectionContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <AdminLabel>Início</AdminLabel>
                      <Input
                        type="date"
                        name="display_from"
                        data-field-path="display_from"
                        aria-invalid={errors.display_from ? true : undefined}
                        value={draft.display_from}
                        onChange={(e) =>
                          onDraftChange("display_from", e.target.value)
                        }
                      />
                      <AdminFieldError message={errors.display_from} />
                    </div>
                    <div>
                      <AdminLabel>Fim</AdminLabel>
                      <Input
                        type="date"
                        name="display_until"
                        data-field-path="display_until"
                        aria-invalid={errors.display_until ? true : undefined}
                        value={draft.display_until}
                        onChange={(e) =>
                          onDraftChange("display_until", e.target.value)
                        }
                      />
                      <AdminFieldError message={errors.display_until} />
                    </div>
                  </div>
                </AdminFormSectionContent>
              </>
            )}

            <AdminFormSectionTitle title="Imagens" className="border-t" />
            <AdminFormSectionContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <AdminLabel>Imagem desktop *</AdminLabel>
                  <LibraryAssetPicker
                    value={{ library_id: draft.desktop_image_library_id }}
                    type="IMAGE"
                    variant="image"
                    accept={CMS_IMAGE_ACCEPT}
                    hint={BANNER_IMAGE_HINTS.desktop}
                    fieldPath="desktop_image_library_id"
                    error={errors.desktop_image_library_id}
                    errorId="banner-desktop-image-error"
                    onChange={(asset: LibraryPickedAsset | null) =>
                      onDraftChange(
                        "desktop_image_library_id",
                        asset?.library_id ?? "",
                      )
                    }
                  />
                </div>
                <div>
                  <AdminLabel>Imagem mobile</AdminLabel>
                  <LibraryAssetPicker
                    value={
                      draft.mobile_image_library_id
                        ? { library_id: draft.mobile_image_library_id }
                        : null
                    }
                    type="IMAGE"
                    variant="image"
                    accept={CMS_IMAGE_ACCEPT}
                    hint={BANNER_IMAGE_HINTS.mobile}
                    fieldPath="mobile_image_library_id"
                    error={errors.mobile_image_library_id}
                    errorId="banner-mobile-image-error"
                    onChange={(asset: LibraryPickedAsset | null) =>
                      onDraftChange(
                        "mobile_image_library_id",
                        asset?.library_id ?? "",
                      )
                    }
                  />
                </div>
              </div>
            </AdminFormSectionContent>
          </AdminFormSection>
        </div>

        {/* Preview side panel */}
        <div className="space-y-4">
          <AdminFormSection title="Prévia — Desktop" raw>
            <AdminFormSectionContent>
              <div className="relative overflow-hidden rounded-md border border-border bg-muted">
                {draft.desktop_image_library_id ? (
                  <BannerImagePreview
                    libraryId={draft.desktop_image_library_id}
                    alt="Preview desktop"
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center">
                    <ImageIcon className="size-10 text-muted-foreground/30" />
                  </div>
                )}
                <BannerTextOverlay draft={draft} />
              </div>
            </AdminFormSectionContent>

            {draft.mobile_image_library_id && (
              <>
                <AdminFormSectionTitle
                  title="Prévia — Mobile"
                  className="border-t"
                />
                <AdminFormSectionContent>
                  <div className="relative overflow-hidden rounded-md border border-border bg-muted">
                    <BannerImagePreview
                      libraryId={draft.mobile_image_library_id}
                      alt="Preview mobile"
                      className="h-24 w-full object-cover"
                    />
                    <BannerTextOverlay draft={draft} />
                  </div>
                </AdminFormSectionContent>
              </>
            )}
          </AdminFormSection>
        </div>
      </div>
    </AdminPageLayout>
  );
}
