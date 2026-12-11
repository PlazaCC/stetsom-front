"use client";

import { useGetApiConfig } from "@/api/stetsom";
import { patchApiConfig } from "@/api/stetsom/endpoints/config/config";
import type {
  CmsConfig,
  I18nString,
  PatchApiConfigBody,
} from "@/api/stetsom/model";
import Image from "next/image";
import {
  AdminFormSection,
  AdminFormSectionContent,
  AdminFormSectionTitle,
} from "@/app/admin/_components/crud/admin-form-section";
import {
  AdminInput as Input,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import {
  AdminEditorFooterSkeleton,
  AdminFormSkeleton,
} from "@/app/admin/_components/crud/admin-skeletons";
import { SortableList } from "@/app/admin/_components/crud/sortable-list";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { LibraryAssetPicker } from "@/app/admin/_components/crud/library-asset-picker";
import { DEFAULT_BRAND_LOGOS } from "@/lib/brand";
import { SOCIAL_ICON_OPTIONS } from "@/lib/social-icons";
import type {
  LibraryAssetRef,
  LibraryPickedAsset,
} from "@/app/admin/_components/crud/library-asset-ref";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Plus, Share2, Trash2 } from "lucide-react";

export type ConfigTab = "identidade-visual" | "empresa" | "redes-sociais";

type LogoField = "logo_dark" | "logo_white";

function logoRef(url?: string): LibraryAssetRef {
  return { file_url: url };
}

function sharedLogoUrl(value?: I18nString): string | undefined {
  return [value?.pt, value?.en, value?.es].find((url) => url?.trim())?.trim();
}

function ConfigForm({
  activeTab,
  initialConfig,
}: {
  activeTab: ConfigTab;
  initialConfig: CmsConfig;
}) {
  const [config, setConfig] = useState<CmsConfig>(initialConfig);
  const adminToast = useAdminToast();
  const formErrors = useApiFormErrors();
  const companyFieldPaths: (keyof CmsConfig)[] = [
    "company_name",
    "company_email",
    "company_phone",
    "company_whatsapp",
    "company_address",
  ];
  const unmappedFieldErrors = Object.entries(formErrors.errors)
    .filter(([path]) => !companyFieldPaths.includes(path as keyof CmsConfig))
    .map(([path, message]) => `${path}: ${message}`)
    .join(" ");
  const { mutate: updateConfig, isPending } = useMutation({
    mutationFn: (body: PatchApiConfigBody) => patchApiConfig(body),
  });

  function handleChange(key: keyof CmsConfig, value: string) {
    formErrors.clear(key);
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  function handleLogoChange(
    field: LogoField,
    asset: LibraryPickedAsset | null,
  ) {
    formErrors.clear(field);
    setConfig((prev) => ({
      ...prev,
      [field]: { pt: asset?.file_url ?? "" },
    }));
  }

  function handleSave() {
    const body: PatchApiConfigBody = {
      company_name: config.company_name,
      company_email: config.company_email,
      company_phone: config.company_phone,
      company_whatsapp: config.company_whatsapp,
      company_address: config.company_address,
      social_links: (config.social_links ?? []).filter(
        (link) => link.name.trim() && link.url.trim(),
      ),
      logo_dark: config.logo_dark
        ? { pt: sharedLogoUrl(config.logo_dark) ?? "" }
        : undefined,
      logo_white: config.logo_white
        ? { pt: sharedLogoUrl(config.logo_white) ?? "" }
        : undefined,
    };
    updateConfig(body, {
      onSuccess: () => {
        formErrors.clear();
        toast.success("Configurações salvas com sucesso");
      },
      onError: (err) => {
        formErrors.capture(err);
        adminToast.apiError(err, "Não foi possível salvar as configurações.");
      },
    });
  }

  return (
    <AdminPageLayout
      footer={
        <EditorFooter
          onPrimary={handleSave}
          primaryLabel="Salvar configurações"
          isPrimaryLoading={isPending}
        />
      }
    >
      <AdminFieldError message={formErrors.formMessage} />
      <AdminFieldError
        id="config-unmapped-field-errors"
        message={unmappedFieldErrors || undefined}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave();
        }}
        className="space-y-5"
      >
        {activeTab === "identidade-visual" && (
          <AdminFormSection title="Logos do site" raw>
            <AdminFormSectionContent>
              <AdminFormSectionTitle
                title="Logo clara para fundos escuros"
                description="Usada no cabeçalho transparente e no rodapé."
              />
              <div className="max-w-xl">
                <LibraryAssetPicker
                  label="Logo do site"
                  type="IMAGE"
                  variant="image"
                  value={logoRef(sharedLogoUrl(config.logo_dark))}
                  previewFit="contain"
                  previewBackgroundClassName="bg-neutral-950"
                  hint="Logo horizontal, de preferência SVG ou PNG transparente. Preserve a proporção original; limite de 10 MB."
                  fallbackPreview={
                    <Image
                      src={DEFAULT_BRAND_LOGOS.onDark}
                      alt=""
                      width={239}
                      height={48}
                      unoptimized
                      className="h-auto max-h-10 w-full object-contain"
                    />
                  }
                  fallbackDescription="Logo padrão usada no site até uma imagem da biblioteca ser escolhida."
                  onChange={(asset) => handleLogoChange("logo_dark", asset)}
                />
              </div>
            </AdminFormSectionContent>

            <AdminFormSectionTitle
              title="Logo escura para fundos claros"
              description="Usada no cabeçalho quando o fundo está branco."
              className="border-t"
            />
            <AdminFormSectionContent>
              <div className="max-w-xl">
                <LibraryAssetPicker
                  label="Logo do site"
                  type="IMAGE"
                  variant="image"
                  value={logoRef(sharedLogoUrl(config.logo_white))}
                  previewFit="contain"
                  hint="Logo escura, de preferência SVG ou PNG transparente. Preserve a proporção original; limite de 10 MB."
                  fallbackPreview={
                    <Image
                      src={DEFAULT_BRAND_LOGOS.onLight}
                      alt=""
                      width={239}
                      height={48}
                      unoptimized
                      className="h-auto max-h-10 w-full object-contain"
                    />
                  }
                  fallbackDescription="Logo padrão usada no site até uma imagem da biblioteca ser escolhida."
                  onChange={(asset) => handleLogoChange("logo_white", asset)}
                />
              </div>
            </AdminFormSectionContent>
          </AdminFormSection>
        )}

        {activeTab === "empresa" && (
          <AdminFormSection title="Contato e endereço" raw>
            <AdminFormSectionContent>
              <div>
                <AdminLabel htmlFor="company-name">Nome da empresa</AdminLabel>
                <Input
                  id="company-name"
                  name="company_name"
                  data-field-path="company_name"
                  aria-invalid={Boolean(formErrors.errors.company_name)}
                  aria-describedby={
                    formErrors.errors.company_name
                      ? "company-name-error"
                      : undefined
                  }
                  value={config.company_name}
                  onChange={(e) => handleChange("company_name", e.target.value)}
                />
                <AdminFieldError
                  id="company-name-error"
                  message={formErrors.errors.company_name}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <AdminLabel htmlFor="company-email">E-mail</AdminLabel>
                  <Input
                    id="company-email"
                    type="email"
                    name="company_email"
                    data-field-path="company_email"
                    aria-invalid={Boolean(formErrors.errors.company_email)}
                    aria-describedby={
                      formErrors.errors.company_email
                        ? "company-email-error"
                        : undefined
                    }
                    value={config.company_email}
                    onChange={(e) =>
                      handleChange("company_email", e.target.value)
                    }
                  />
                  <AdminFieldError
                    id="company-email-error"
                    message={formErrors.errors.company_email}
                  />
                </div>
                <div>
                  <AdminLabel htmlFor="company-phone">Telefone</AdminLabel>
                  <Input
                    id="company-phone"
                    name="company_phone"
                    data-field-path="company_phone"
                    aria-invalid={Boolean(formErrors.errors.company_phone)}
                    aria-describedby={
                      formErrors.errors.company_phone
                        ? "company-phone-error"
                        : undefined
                    }
                    value={config.company_phone}
                    onChange={(e) =>
                      handleChange("company_phone", e.target.value)
                    }
                  />
                  <AdminFieldError
                    id="company-phone-error"
                    message={formErrors.errors.company_phone}
                  />
                </div>
              </div>
              <div>
                <AdminLabel htmlFor="company-whatsapp">WhatsApp</AdminLabel>
                <Input
                  id="company-whatsapp"
                  type="tel"
                  name="company_whatsapp"
                  data-field-path="company_whatsapp"
                  aria-invalid={Boolean(formErrors.errors.company_whatsapp)}
                  aria-describedby={[
                    "company-whatsapp-hint",
                    formErrors.errors.company_whatsapp
                      ? "company-whatsapp-error"
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  value={config.company_whatsapp}
                  onChange={(e) =>
                    handleChange("company_whatsapp", e.target.value)
                  }
                />
                <AdminFieldError
                  id="company-whatsapp-error"
                  message={formErrors.errors.company_whatsapp}
                />
                <p
                  id="company-whatsapp-hint"
                  className="mt-1 text-xs text-muted-foreground"
                >
                  Inclua o código do país e o DDD. Deixe em branco para ocultar
                  o botão no menu mobile.
                </p>
              </div>
              <div>
                <AdminLabel htmlFor="company-address">Endereço</AdminLabel>
                <Input
                  id="company-address"
                  name="company_address"
                  data-field-path="company_address"
                  aria-invalid={Boolean(formErrors.errors.company_address)}
                  aria-describedby={
                    formErrors.errors.company_address
                      ? "company-address-error"
                      : undefined
                  }
                  value={config.company_address}
                  onChange={(e) =>
                    handleChange("company_address", e.target.value)
                  }
                />
                <AdminFieldError
                  id="company-address-error"
                  message={formErrors.errors.company_address}
                />
              </div>
            </AdminFormSectionContent>
          </AdminFormSection>
        )}

        {activeTab === "redes-sociais" && (
          <AdminFormSection title="Perfis oficiais" raw>
            <AdminFormSectionContent className="gap-2 px-2 py-2 sm:gap-3 sm:px-5 sm:py-3">
              <p className="text-sm text-muted-foreground">
                Configure os links e confira o logo que será exibido no rodapé.
              </p>
              {(config.social_links ?? []).length === 0 && (
                <div className="flex items-center gap-3 rounded-md border border-dashed bg-muted/30 px-3 py-3 text-sm text-muted-foreground">
                  <Share2 aria-hidden="true" className="size-4 shrink-0" />
                  <span>Nenhuma rede social configurada.</span>
                </div>
              )}
              <SortableList
                items={config.social_links ?? []}
                getId={(link) => link.id}
                onReorder={(social_links) => {
                  formErrors.clear("social_links");
                  setConfig((current) => ({ ...current, social_links }));
                }}
                append={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-fit"
                    onClick={() => {
                      formErrors.clear("social_links");
                      setConfig((current) => ({
                        ...current,
                        social_links: [
                          ...(current.social_links ?? []),
                          {
                            id: crypto.randomUUID(),
                            name: "",
                            url: "",
                            icon: "instagram",
                          },
                        ],
                      }));
                    }}
                  >
                    <Plus aria-hidden="true" />
                    Adicionar rede social
                  </Button>
                }
                renderItem={(link, handle, controls) => {
                  const prefix = `social-link-${link.id}`;
                  const namePath = `social_links.${controls.index}.name`;
                  const urlPath = `social_links.${controls.index}.url`;
                  const iconPath = `social_links.${controls.index}.icon`;
                  return (
                    <div
                      className={`rounded-md border bg-card p-2 sm:p-3 ${controls.isDragging ? "shadow-lg" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {handle}
                          <span className="truncate text-xs text-muted-foreground">
                            {controls.position}.{" "}
                            {link.name || "Nova rede social"}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-md"
                            aria-label={`Mover ${link.name || "rede social"} para cima`}
                            title="Mover para cima"
                            className="size-7 text-muted-foreground sm:size-8"
                            disabled={!controls.canMoveUp}
                            onClick={controls.moveUp}
                          >
                            <ChevronUp
                              aria-hidden="true"
                              className="size-3.5 sm:size-4"
                            />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-md"
                            aria-label={`Mover ${link.name || "rede social"} para baixo`}
                            title="Mover para baixo"
                            className="size-7 text-muted-foreground sm:size-8"
                            disabled={!controls.canMoveDown}
                            onClick={controls.moveDown}
                          >
                            <ChevronDown
                              aria-hidden="true"
                              className="size-3.5 sm:size-4"
                            />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-md"
                            aria-label={`Remover ${link.name || "rede social"}`}
                            title={`Remover ${link.name || "rede social"}`}
                            className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-8"
                            onClick={() => {
                              formErrors.clear("social_links");
                              setConfig((current) => ({
                                ...current,
                                social_links: current.social_links?.filter(
                                  (item) => item.id !== link.id,
                                ),
                              }));
                            }}
                          >
                            <Trash2
                              aria-hidden="true"
                              className="size-3.5 sm:size-4"
                            />
                          </Button>
                        </div>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(9rem,.8fr)_minmax(14rem,1.5fr)_minmax(10rem,.8fr)] sm:gap-3">
                        <div className="min-w-0">
                          <AdminLabel htmlFor={`${prefix}-name`}>
                            Nome
                          </AdminLabel>
                          <Input
                            id={`${prefix}-name`}
                            name={namePath}
                            data-field-path={namePath}
                            aria-invalid={
                              Boolean(formErrors.errors[namePath]) || undefined
                            }
                            aria-describedby={
                              formErrors.errors[namePath]
                                ? "config-unmapped-field-errors"
                                : undefined
                            }
                            className="h-9"
                            value={link.name}
                            onChange={(event) => {
                              formErrors.clear(namePath);
                              setConfig((current) => ({
                                ...current,
                                social_links: current.social_links?.map(
                                  (item, i) =>
                                    i === controls.index
                                      ? { ...item, name: event.target.value }
                                      : item,
                                ),
                              }));
                            }}
                            placeholder="TikTok"
                          />
                        </div>
                        <div className="col-span-2 col-start-1 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                          <AdminLabel htmlFor={`${prefix}-url`}>
                            Link
                          </AdminLabel>
                          <Input
                            id={`${prefix}-url`}
                            name={urlPath}
                            data-field-path={urlPath}
                            aria-invalid={
                              Boolean(formErrors.errors[urlPath]) || undefined
                            }
                            aria-describedby={
                              formErrors.errors[urlPath]
                                ? "config-unmapped-field-errors"
                                : undefined
                            }
                            type="url"
                            className="h-9"
                            value={link.url}
                            onChange={(event) => {
                              formErrors.clear(urlPath);
                              setConfig((current) => ({
                                ...current,
                                social_links: current.social_links?.map(
                                  (item, i) =>
                                    i === controls.index
                                      ? { ...item, url: event.target.value }
                                      : item,
                                ),
                              }));
                            }}
                            placeholder="https://tiktok.com/@stetsom"
                          />
                        </div>
                        <div className="col-start-2 row-start-1 min-w-0 sm:col-start-3">
                          <AdminLabel htmlFor={`${prefix}-icon`}>
                            Logo
                          </AdminLabel>
                          <Select
                            value={link.icon}
                            onValueChange={(value) => {
                              if (value === null) return;
                              formErrors.clear(iconPath);
                              const icon = value;
                              setConfig((current) => ({
                                ...current,
                                social_links: current.social_links?.map(
                                  (item, i) =>
                                    i === controls.index
                                      ? { ...item, icon }
                                      : item,
                                ),
                              }));
                            }}
                          >
                            <SelectTrigger
                              id={`${prefix}-icon`}
                              data-field-path={iconPath}
                              aria-label={`Logo de ${link.name || "rede social"}`}
                              aria-invalid={
                                Boolean(formErrors.errors[iconPath]) ||
                                undefined
                              }
                              aria-describedby={
                                formErrors.errors[iconPath]
                                  ? "config-unmapped-field-errors"
                                  : undefined
                              }
                              className="w-full"
                            >
                              <SelectValue placeholder="Escolha" />
                            </SelectTrigger>
                            <SelectContent align="start">
                              {SOCIAL_ICON_OPTIONS.map((option) => (
                                <SelectItem
                                  key={option.icon}
                                  value={option.icon}
                                >
                                  <span className="flex items-center gap-2">
                                    <span
                                      aria-hidden="true"
                                      className={`inline-block size-4 shrink-0 ${option.className}`}
                                    />
                                    <span>{option.name}</span>
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
            </AdminFormSectionContent>
          </AdminFormSection>
        )}
      </form>
    </AdminPageLayout>
  );
}

export function ConfigContent({ activeTab }: { activeTab: ConfigTab }) {
  const configQuery = useGetApiConfig();

  if (configQuery.isLoading) {
    return (
      <AdminPageLayout footer={<AdminEditorFooterSkeleton />}>
        <AdminFormSkeleton sections={2} />
      </AdminPageLayout>
    );
  }

  if (!configQuery.data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
        <p className="text-sm font-medium text-destructive">
          Erro ao carregar configurações.
        </p>
        <button
          type="button"
          onClick={() => configQuery.refetch()}
          className="text-sm text-primary underline underline-offset-4"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <ConfigForm
      key="config-form"
      activeTab={activeTab}
      initialConfig={configQuery.data}
    />
  );
}
