"use client";

import { patchApiLibraryId } from "@/api/stetsom";
import { LibraryAssetType, type LibraryAsset } from "@/api/stetsom/model";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import {
  AdminInput as Input,
  AdminLabel,
  AdminSelect,
} from "@/app/admin/_components/crud/admin-input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { getApiError } from "@/lib/api/error-utils";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { AssetRedirectsTab } from "./asset-redirects-tab";
import { AssetTypeIcon } from "./asset-type-icon";
import { AssetVersionsTab } from "./asset-versions-tab";
import {
  assetAltText,
  getCurrentVersionUrl,
  isImageAsset,
  isPdfShelf,
  PDF_SHELF_OPTIONS,
} from "./lib";

// The file name is not editable: it comes from the uploaded file and shapes the
// object key in the bucket, so a rename here would only desync the two.
const altSchema = z
  .object({
    pt: z.string().trim().max(2000, "Use até 2000 caracteres."),
    en: z.string().max(2000, "Use até 2000 caracteres.").optional(),
    es: z.string().max(2000, "Use até 2000 caracteres.").optional(),
  })
  .superRefine((value, context) => {
    if (!value.pt && (value.en || value.es)) {
      context.addIssue({
        code: "custom",
        path: ["pt"],
        message:
          "Informe o texto em português antes de preencher outros idiomas.",
      });
    }
  });

const formSchema = z.object({
  type: z.enum(LibraryAssetType),
  alt: altSchema,
  tags: z.string(),
  redirect_paths: z.array(z.string()),
});

type FormValues = z.infer<typeof formSchema>;

interface EditAssetDialogProps {
  asset: LibraryAsset;
  onClose: () => void;
  /** Called after a successful save or new version so the list can refresh. */
  onSaved: () => void;
}

export function EditAssetDialog({
  asset,
  onClose,
  onSaved,
}: EditAssetDialogProps) {
  const [tab, setTab] = useState<"data" | "versions" | "redirects">("data");
  const toast = useAdminToast();

  const form = useForm<FormValues>({
    resolver: standardSchemaResolver(formSchema),
    defaultValues: {
      type: asset.type,
      alt: asset.alt ?? { pt: "" },
      tags: asset.tags.join(", "),
      redirect_paths: asset.redirect_paths ?? [],
    },
  });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const alt: { pt: string; en?: string; es?: string } = {
        pt: values.alt.pt,
      };
      if (values.alt.en) alt.en = values.alt.en;
      if (values.alt.es) alt.es = values.alt.es;
      const hasAnyAlt = Object.values(alt).some((v) => v.length > 0);
      return patchApiLibraryId(asset.id, {
        type: values.type !== asset.type ? values.type : undefined,
        alt: hasAnyAlt ? alt : undefined,
        tags: values.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        redirect_paths: values.redirect_paths
          .map((p) => p.trim())
          .filter(Boolean),
      });
    },
    onSuccess: () => {
      toast.success("Asset atualizado");
      onSaved();
    },
    onError: (error) => {
      const apiError = getApiError(error);
      let hasFieldError = false;
      let hasDataFieldError = false;
      let hasRedirectPathsError = false;
      for (const [path, message] of Object.entries(apiError.fields)) {
        if (path === "alt.pt" || path === "alt.en" || path === "alt.es") {
          form.setError(path, { type: "server", message });
          hasFieldError = true;
          hasDataFieldError = true;
        } else if (
          path === "type" ||
          path === "tags" ||
          path === "redirect_paths"
        ) {
          form.setError(path, { type: "server", message });
          hasFieldError = true;
          if (path === "redirect_paths") hasRedirectPathsError = true;
          else hasDataFieldError = true;
        }
      }
      if (hasDataFieldError) setTab("data");
      else if (hasRedirectPathsError) setTab("redirects");
      if (hasDataFieldError && hasRedirectPathsError) {
        form.setError("root.serverError", {
          type: "server",
          message:
            "Revise os campos indicados nas abas Dados e Redirecionamentos.",
        });
      } else if (!hasFieldError) {
        form.setError("root.serverError", {
          type: "server",
          message: apiError.message,
        });
      }
      toast.apiError(error, "Não foi possível salvar o asset");
    },
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  const previewUrl = getCurrentVersionUrl(asset);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton
        className="max-h-[85vh] w-[95vw] overflow-hidden p-0 md:h-[70vh] md:w-[60vw] md:max-w-none"
      >
        <div className="grid md:h-full md:grid-cols-[1fr_380px]">
          {/* Preview */}
          <div className="flex min-h-60 items-center justify-center overflow-hidden bg-muted p-4 md:min-h-0">
            {isImageAsset(asset) && previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={assetAltText(asset)}
                className="max-h-[60vh] w-full object-contain md:max-h-full"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <AssetTypeIcon type={asset.type} className="size-20" />
                <span className="max-w-full truncate px-4 text-sm">
                  {asset.filename}
                </span>
              </div>
            )}
          </div>

          {/* Right column */}
          <div className="flex min-h-0 flex-col border-t md:border-t-0 md:border-l">
            <DialogHeader className="border-b p-4">
              <DialogTitle className="truncate pr-8">
                {asset.filename}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
              <Tabs
                value={tab}
                onValueChange={(v) => setTab(v as "data" | "versions")}
                className="min-h-0 flex-1 gap-0"
              >
                <TabsList className="mx-5 mt-4">
                  <TabsTrigger value="data">Dados</TabsTrigger>
                  <TabsTrigger value="versions">
                    Versões ({asset.versions.length})
                  </TabsTrigger>
                  <TabsTrigger value="redirects">
                    Redirecionamentos ({(asset.redirect_paths ?? []).length})
                  </TabsTrigger>
                </TabsList>

                <DialogBody className="p-4">
                  <AdminFieldError
                    message={form.formState.errors.root?.serverError?.message}
                  />
                  <TabsContent value="data" className="flex flex-col gap-4">
                    {isPdfShelf(asset.type) && (
                      <Field>
                        <AdminLabel htmlFor="asset-type">Categoria</AdminLabel>
                        <AdminSelect
                          id="asset-type"
                          aria-invalid={Boolean(form.formState.errors.type)}
                          {...form.register("type")}
                        >
                          {PDF_SHELF_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </AdminSelect>
                        <AdminFieldError
                          message={form.formState.errors.type?.message}
                        />
                      </Field>
                    )}

                    <Controller
                      control={form.control}
                      name="alt"
                      render={({ field }) => (
                        <I18nInput
                          label="Texto alternativo (alt)"
                          value={field.value}
                          onChange={field.onChange}
                          fieldPath="alt"
                          errors={{
                            pt: form.formState.errors.alt?.pt?.message,
                            en: form.formState.errors.alt?.en?.message,
                            es: form.formState.errors.alt?.es?.message,
                          }}
                          onClearError={(locale) =>
                            form.clearErrors(`alt.${locale}`)
                          }
                        />
                      )}
                    />

                    <Field>
                      <AdminLabel htmlFor="asset-tags">
                        Tags (separadas por vírgula)
                      </AdminLabel>
                      <Input
                        id="asset-tags"
                        placeholder="hero, amplificador, 2024"
                        aria-invalid={Boolean(form.formState.errors.tags)}
                        {...form.register("tags")}
                      />
                      <AdminFieldError
                        message={form.formState.errors.tags?.message}
                      />
                    </Field>
                  </TabsContent>

                  <TabsContent value="versions">
                    <AssetVersionsTab asset={asset} onUploaded={onSaved} />
                  </TabsContent>

                  <TabsContent value="redirects">
                    <AdminFieldError
                      message={form.formState.errors.redirect_paths?.message}
                    />
                    <Controller
                      control={form.control}
                      name="redirect_paths"
                      render={({ field }) => (
                        <AssetRedirectsTab
                          value={field.value}
                          onChange={field.onChange}
                        />
                      )}
                    />
                  </TabsContent>
                </DialogBody>
              </Tabs>

              <DialogFooter className="mx-0 mb-0 rounded-none">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? "Salvando…" : "Salvar"}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
