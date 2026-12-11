"use client";
import { adminHref } from "@/lib/admin-url";

import type {
  Banner,
  BannerPayload,
  I18nString,
  PatchApiBannersIdBody,
  PostApiBannersBody,
} from "@/api/stetsom/model";
import {
  postApiBanners,
  patchApiBannersId,
  patchApiBannersIdPosition,
  deleteApiBannersId,
  getGetApiBannersQueryKey,
} from "@/api/stetsom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { toApiLocale } from "@/i18n/locale";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BannerFormState,
  BannerForm,
  EMPTY_FORM_STATE,
  bannerToFormState,
} from "./banner-form";

function scheduledInstant(value: string): string | null {
  return value || null;
}

/** The API needs `pt` whenever a title is sent; an all-empty title clears it. */
function titlePayload(title: I18nString): I18nString | null {
  const hasAny = [title.pt, title.en, title.es].some((v) => v?.trim());
  return hasAny ? title : null;
}

/** Mirrors the API's create/update rules so the editor gets a reason up front. */
function validateDraft(
  draft: BannerFormState,
  existingBanner?: Banner | null,
): string[] {
  const issues: string[] = [];
  if (!draft.name.trim()) issues.push("Informe o nome do banner.");
  if (draft.available_locales.length === 0)
    issues.push("Selecione ao menos um idioma disponível.");
  if (!draft.desktop_image_library_id) issues.push("Escolha a imagem desktop.");
  if (
    !draft.product_id &&
    draft.href.trim() &&
    !/^(\/|https?:\/\/)/i.test(draft.href.trim())
  )
    issues.push('O link deve começar com "http://", "https://" ou "/".');
  if (draft.product_id && draft.link_url && !/^[?#]/.test(draft.link_url))
    issues.push('Os parâmetros da URL devem começar com "?" ou "#".');
  if (
    (draft.title.en?.trim() || draft.title.es?.trim()) &&
    !draft.title.pt.trim()
  )
    issues.push("Preencha o título em português antes dos outros idiomas.");
  if (draft.status === "SCHEDULED" && !draft.scheduled_at)
    issues.push("Informe a data e hora futuras para agendar o banner.");
  const scheduledAt = draft.scheduled_at ? new Date(draft.scheduled_at) : null;
  const scheduleUnchanged =
    existingBanner?.status === "SCHEDULED" &&
    draft.scheduled_at === (existingBanner.scheduled_at ?? "");
  if (
    draft.status === "SCHEDULED" &&
    scheduledAt &&
    (Number.isNaN(scheduledAt.getTime()) ||
      (!scheduleUnchanged && scheduledAt <= new Date()))
  )
    issues.push("A data e hora de início devem estar no futuro.");
  return issues;
}

interface BannerFormPageProps {
  mode: "create";
}

interface BannerFormPageEditProps {
  mode: "edit";
  banner: Banner;
  banners: Banner[];
}

type Props = BannerFormPageProps | BannerFormPageEditProps;

export function BannerFormPage(props: Props) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const toast = useAdminToast();
  const formErrors = useApiFormErrors();
  const isCreating = props.mode === "create";
  const initialBanner = props.mode === "edit" ? props.banner : null;

  const [draft, setDraft] = useState<BannerFormState>(
    initialBanner ? bannerToFormState(initialBanner) : EMPTY_FORM_STATE,
  );
  const [orderedBanners, setOrderedBanners] = useState<Banner[]>(
    props.mode === "edit" ? props.banners : [],
  );

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetApiBannersQueryKey() });
  }

  const createBanner = useMutation({
    mutationFn: (body: PostApiBannersBody) => postApiBanners(body),
    onError: (e) => {
      formErrors.capture(e);
      toast.apiError(e, "Não foi possível criar o banner");
    },
  });
  const updateBanner = useMutation({
    mutationFn: ({ id, body }: { id: string; body: PatchApiBannersIdBody }) =>
      patchApiBannersId(id, body),
    onError: (e) => {
      formErrors.capture(e);
      toast.apiError(e, "Não foi possível salvar o banner");
    },
  });
  const deleteBanner = useMutation({
    mutationFn: (id: string) => deleteApiBannersId(id),
    onSuccess: invalidate,
    onError: (e) => toast.apiError(e, "Não foi possível excluir o banner"),
  });
  const repositionBanner = useMutation({
    mutationFn: ({ id, position }: { id: string; position: number }) =>
      patchApiBannersIdPosition(id, { position }),
    onError: (e) =>
      toast.apiError(e, "Não foi possível alterar a posição do banner"),
  });
  const isSaving = createBanner.isPending || updateBanner.isPending;

  function handleDraftChange<K extends keyof BannerFormState>(
    key: K,
    value: BannerFormState[K],
  ) {
    formErrors.clear(String(key));
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function buildPayload(): PostApiBannersBody {
    const isProductDestination = Boolean(draft.product_id);
    return {
      name: draft.name,
      product_id: draft.product_id || null,
      desktop_image_library_id: draft.desktop_image_library_id,
      mobile_image_library_id: draft.mobile_image_library_id || null,
      link_url: isProductDestination ? draft.link_url || null : null,
      href: isProductDestination ? null : draft.href || null,
      title: titlePayload(draft.title),
      label: draft.label || null,
      status: draft.status,
      available_locales: draft.available_locales.map(toApiLocale),
      scheduled_at:
        draft.status === "SCHEDULED"
          ? scheduledInstant(draft.scheduled_at)
          : null,
    };
  }

  function buildUpdatePayload(): PatchApiBannersIdBody {
    const isProductDestination = Boolean(draft.product_id);
    return {
      name: draft.name || undefined,
      product_id: draft.product_id || null,
      desktop_image_library_id: draft.desktop_image_library_id || undefined,
      mobile_image_library_id: draft.mobile_image_library_id || null,
      link_url: isProductDestination ? draft.link_url || null : null,
      href: isProductDestination ? null : draft.href || null,
      title: titlePayload(draft.title),
      label: draft.label || null,
      status: draft.status,
      available_locales: draft.available_locales.map(toApiLocale),
      scheduled_at:
        draft.status === "SCHEDULED"
          ? scheduledInstant(draft.scheduled_at)
          : null,
    };
  }

  async function handleSave() {
    const issues = validateDraft(draft, initialBanner);
    if (issues.length > 0) {
      toast.error("Revise o banner antes de salvar", issues.join(" "));
      return;
    }

    let result: BannerPayload;

    try {
      if (isCreating) {
        result = await createBanner.mutateAsync(buildPayload());
      } else if (initialBanner) {
        result = await updateBanner.mutateAsync({
          id: initialBanner.id,
          body: buildUpdatePayload(),
        });
        const position = orderedBanners.findIndex(
          (banner) => banner.id === initialBanner.id,
        );
        if (position >= 0 && position !== initialBanner.order) {
          await repositionBanner.mutateAsync({
            id: initialBanner.id,
            position,
          });
        }
      } else {
        return;
      }
    } catch {
      // The mutation's onError already surfaced the toast; stay on the form.
      return;
    }
    void result.banner;

    invalidate();
    router.push(adminHref("/admin/banners"));
  }

  async function handleDelete() {
    if (!initialBanner) return;
    try {
      await deleteBanner.mutateAsync(initialBanner.id);
    } catch {
      return;
    }
    router.push(adminHref("/admin/banners"));
  }

  function handleReorderChange(items: Banner[]) {
    if (
      !initialBanner ||
      !items.some((banner) => banner.id === initialBanner.id)
    )
      return;
    setOrderedBanners(items);
  }

  function handleCancel() {
    router.push(adminHref("/admin/banners"));
  }

  return (
    <BannerForm
      draft={draft}
      isCreating={isCreating}
      isSaving={isSaving}
      onDraftChange={handleDraftChange}
      onSave={handleSave}
      onCancel={handleCancel}
      onDelete={initialBanner ? handleDelete : undefined}
      isDeleting={deleteBanner.isPending}
      banners={orderedBanners}
      currentBannerId={initialBanner?.id}
      onReorderChange={initialBanner ? handleReorderChange : undefined}
      errors={formErrors.errors}
      formMessage={formErrors.formMessage}
      onClearError={formErrors.clear}
    />
  );
}
