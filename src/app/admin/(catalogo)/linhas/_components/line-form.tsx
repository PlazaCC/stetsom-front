"use client";
import { adminHref } from "@/lib/admin-url";

import {
  deleteApiCategoriesIdLinesLineId,
  getGetApiCategoriesAdminQueryKey,
  patchApiCategoriesIdLinesLineId,
  postApiCategoriesIdLines,
  useGetApiCategoriesAdmin,
  useGetApiProductsAdminId,
} from "@/api/stetsom";
import type { Category, I18nString, Line } from "@/api/stetsom/model";
import { SetRouteLabel } from "@/app/admin/_components/admin-route-meta";
import { AdminProductPicker } from "@/app/admin/_components/crud/admin-product-picker";
import {
  AdminFormSection,
  AdminFormSectionContent,
} from "@/app/admin/_components/crud/admin-form-section";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminEditorFooterSkeleton,
  AdminFormSkeleton,
} from "@/app/admin/_components/crud/admin-skeletons";
import { AdminReorderField } from "@/app/admin/_components/crud/admin-reorder-field";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { LocalizedNameSlugFields } from "@/app/admin/_components/crud/localized-name-slug-fields";
import { RelatedProductsTable } from "@/app/admin/_components/crud/related-products-table";
import { AdminLabel } from "@/app/admin/_components/crud/admin-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { cn } from "@/lib/utils";
import { slugify } from "@/lib/utils/slugify";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ImageIcon, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toApiError } from "@/api/stetsom/orval-client";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";

interface LineFormProps {
  lineId?: string;
  initialCategoryId?: string;
}

interface LineDraft {
  name: I18nString;
  slug: I18nString;
  categoryId: string;
  order: number;
  orderedLineIds: string[] | null;
  coverProductId: string;
  coverImageId: string;
}

const EMPTY_DRAFT: LineDraft = {
  name: { pt: "" },
  slug: { pt: "" },
  categoryId: "",
  order: 0,
  orderedLineIds: null,
  coverProductId: "",
  coverImageId: "",
};

export function LineForm({ lineId, initialCategoryId }: LineFormProps) {
  const router = useRouter();
  const toast = useAdminToast();
  const formErrors = useApiFormErrors();
  const queryClient = useQueryClient();
  const isCreating = !lineId;
  const categoriesQuery = useGetApiCategoriesAdmin();
  const [draft, setDraft] = useState<LineDraft>({
    ...EMPTY_DRAFT,
    categoryId: initialCategoryId ?? "",
  });
  const [coverDirty, setCoverDirty] = useState(false);
  const hydratedLineId = useRef<string | null>(null);

  const source = useMemo(
    () => findLineSource(categoriesQuery.data, lineId),
    [categoriesQuery.data, lineId],
  );

  useEffect(() => {
    if (!source || hydratedLineId.current === lineId) return;
    hydratedLineId.current = lineId ?? null;
    setDraft(lineToDraft(source.line, source.categoryId));
  }, [lineId, source]);

  useEffect(() => {
    if (!source || !lineId || coverDirty) return;
    const timer = window.setTimeout(
      () =>
        setDraft((current) => ({
          ...current,
          coverProductId: source.line.cover_source?.product_id ?? "",
          coverImageId: source.line.cover_source?.image_id ?? "",
        })),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [coverDirty, lineId, source]);

  const coverProductQuery = useGetApiProductsAdminId(draft.coverProductId, {
    query: { enabled: Boolean(draft.coverProductId) },
  });
  const coverImages = coverProductQuery.data?.product.images ?? [];
  const selectedCategory = (categoriesQuery.data ?? []).find(
    (category) => category.id === (source?.categoryId ?? draft.categoryId),
  );
  const orderableLines = useMemo(() => {
    if (!selectedCategory) return [];
    const lines = [...selectedCategory.lines].sort((a, b) => a.order - b.order);
    if (!draft.orderedLineIds) return lines;
    const positions = new Map(
      draft.orderedLineIds.map((id, index) => [id, index]),
    );
    const originalPositions = new Map(
      lines.map((line, index) => [line.line_id, index]),
    );
    return lines.sort(
      (a, b) =>
        (positions.get(a.line_id) ?? originalPositions.get(a.line_id) ?? 0) -
        (positions.get(b.line_id) ?? originalPositions.get(b.line_id) ?? 0),
    );
  }, [draft.orderedLineIds, selectedCategory]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!draft.categoryId) throw new Error("Selecione uma categoria");
      const body = {
        name: draft.name,
        slug: draft.slug.pt ? draft.slug : { pt: slugify(draft.name.pt) },
        ...(isCreating
          ? { order: selectedCategory?.lines.length ?? draft.order }
          : draft.orderedLineIds
            ? { order: draft.order }
            : {}),
        ...(isCreating
          ? {}
          : {
              cover_source: draft.coverProductId
                ? {
                    product_id: draft.coverProductId,
                    image_id: draft.coverImageId || null,
                  }
                : null,
            }),
      };
      return lineId && source
        ? patchApiCategoriesIdLinesLineId(source.categoryId, lineId, body)
        : postApiCategoriesIdLines(draft.categoryId, body);
    },
    onSuccess: async (saved) => {
      setCoverDirty(false);
      await queryClient.invalidateQueries({
        queryKey: getGetApiCategoriesAdminQueryKey(),
      });
      toast.success(isCreating ? "Linha criada" : "Linha salva");
      if (isCreating) {
        const createdLine = saved.lines.at(-1);
        router.replace(
          adminHref(
            createdLine
              ? `/admin/linhas/${createdLine.line_id}?category=${draft.categoryId}`
              : "/admin/linhas",
          ),
        );
      }
    },
    onError: (error) => {
      formErrors.capture(error);
      toast.apiError(error, "Não foi possível salvar a linha");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () =>
      deleteApiCategoriesIdLinesLineId(source!.categoryId, lineId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: getGetApiCategoriesAdminQueryKey(),
      });
      toast.deleted(source?.line.name.pt ?? "Linha");
      router.replace(adminHref("/admin/linhas"));
    },
    onError: (error) =>
      toast.apiError(error, "Não foi possível excluir a linha"),
  });

  if (categoriesQuery.isError) {
    const error = toApiError(categoriesQuery.error);
    return <LoadErrorState status={error.status} />;
  }
  if (lineId && categoriesQuery.isLoading) {
    return (
      <AdminPageLayout footer={<AdminEditorFooterSkeleton />}>
        <AdminFormSkeleton />
      </AdminPageLayout>
    );
  }
  if (lineId && !source)
    return <NotFoundState message="Linha não encontrada." />;

  const canSave = Boolean(draft.name.pt.trim() && draft.categoryId);
  return (
    <>
      <SetRouteLabel label={isCreating ? undefined : source?.line.name.pt} />
      <AdminPageLayout
        footer={
          <EditorFooter
            onBack={() => router.push(adminHref("/admin/linhas"))}
            onPrimary={() => saveMutation.mutate()}
            primaryLabel={
              saveMutation.isPending
                ? "Salvando..."
                : isCreating
                  ? "Criar linha"
                  : "Salvar alterações"
            }
            isPrimaryLoading={saveMutation.isPending}
            isPrimaryDisabled={!canSave}
            deleteAction={
              !isCreating && source
                ? {
                    label: "Excluir linha",
                    confirmTitle: `Excluir "${source.line.name.pt}"?`,
                    confirmDescription:
                      "A linha só pode ser excluída quando não houver Produtos vinculados.",
                    onConfirm: () => deleteMutation.mutate(),
                    isLoading: deleteMutation.isPending,
                  }
                : undefined
            }
          />
        }
      >
        <AdminFieldError message={formErrors.formMessage} />
        <div className="flex w-full flex-col gap-5">
          <AdminFormSection
            raw
            title="Identidade da linha"
            description="Dados usados para nomear e localizar a linha no catálogo."
          >
            <AdminFormSectionContent>
              <LocalizedNameSlugFields
                draft={draft}
                setDraft={setDraft}
                formErrors={formErrors}
                slugPlaceholder="vulcan"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <AdminLabel>Categoria *</AdminLabel>
                  <Select
                    value={draft.categoryId}
                    onValueChange={(categoryId) =>
                      setDraft((current) => ({
                        ...current,
                        categoryId: categoryId ?? "",
                        order:
                          (categoriesQuery.data ?? []).find(
                            (category) => category.id === categoryId,
                          )?.lines.length ?? 0,
                      }))
                    }
                    disabled={Boolean(lineId)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecione uma categoria">
                        {selectedCategory?.name.pt ?? "Selecione uma categoria"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {(categoriesQuery.data ?? []).map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name.pt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {lineId && source ? (
                  <AdminReorderField
                    label="Posição na categoria"
                    description="Escolha a posição desta linha em relação às demais."
                    dialogTitle="Alterar posição da linha"
                    items={orderableLines}
                    currentItemId={lineId}
                    getId={(line) => line.line_id}
                    onChange={(orderedLines) => {
                      const order = orderedLines.findIndex(
                        (line) => line.line_id === lineId,
                      );
                      if (order < 0) return;
                      setDraft((current) => ({
                        ...current,
                        order,
                        orderedLineIds: orderedLines.map(
                          (line) => line.line_id,
                        ),
                      }));
                    }}
                    renderItem={(line, { isCurrent }) => (
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {line.name.pt}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          /{line.slug.pt}
                        </p>
                        {isCurrent && (
                          <span className="text-xs font-medium text-primary">
                            Esta linha
                          </span>
                        )}
                      </div>
                    )}
                  />
                ) : (
                  <div className="flex flex-col justify-center rounded-lg border border-dashed border-border p-4">
                    <p className="text-sm font-medium">Posição na categoria</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      A linha será adicionada ao final. Depois de salvar, você
                      poderá escolher a posição entre as demais.
                    </p>
                  </div>
                )}
              </div>
            </AdminFormSectionContent>
          </AdminFormSection>

          {!isCreating && source && (
            <AdminFormSection
              raw
              title="Imagem do card da linha"
              description="Escolha uma imagem de um Produto desta Linha ou use o fallback automático."
            >
              <AdminFormSectionContent>
                <div className="grid gap-5 lg:grid-cols-2">
                  <div>
                    <AdminLabel>Produto de referência</AdminLabel>
                    <AdminProductPicker
                      value={draft.coverProductId}
                      onChange={(coverProductId) => {
                        setCoverDirty(true);
                        setDraft((current) => ({
                          ...current,
                          coverProductId,
                          coverImageId: "",
                        }));
                      }}
                      categoryId={source.categoryId}
                      lineId={lineId}
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Sem Produto selecionado, a API usa o Produto publicado
                      mais recente da Linha.
                    </p>
                  </div>
                  <ProductImageSelect
                    images={coverImages}
                    value={draft.coverImageId}
                    onChange={(coverImageId) => {
                      setCoverDirty(true);
                      setDraft((current) => ({ ...current, coverImageId }));
                    }}
                    disabled={!draft.coverProductId}
                    loading={coverProductQuery.isLoading}
                  />
                </div>
              </AdminFormSectionContent>
            </AdminFormSection>
          )}

          {!isCreating && source && (
            <AdminFormSection
              raw
              title="Produtos vinculados"
              description={`Produtos da categoria ${selectedCategory?.name.pt ?? ""} e desta Linha.`}
            >
              <AdminFormSectionContent>
                <RelatedProductsTable
                  categoryId={source.categoryId}
                  lineId={lineId}
                  onProductUnlinked={(productId) => {
                    if (draft.coverProductId !== productId) return;
                    setCoverDirty(false);
                    setDraft((current) => ({
                      ...current,
                      coverProductId: "",
                      coverImageId: "",
                    }));
                  }}
                />
              </AdminFormSectionContent>
            </AdminFormSection>
          )}
        </div>
      </AdminPageLayout>
    </>
  );
}

function lineToDraft(line: Line, categoryId: string): LineDraft {
  return {
    name: line.name,
    slug: line.slug,
    categoryId,
    order: line.order,
    orderedLineIds: null,
    coverProductId: line.cover_source?.product_id ?? "",
    coverImageId: line.cover_source?.image_id ?? "",
  };
}

function findLineSource(categories: Category[] | undefined, lineId?: string) {
  if (!lineId) return undefined;
  for (const category of categories ?? []) {
    const line = category.lines.find((item) => item.line_id === lineId);
    if (line) return { categoryId: category.id, line };
  }
  return undefined;
}

function ProductImageSelect({
  images,
  value,
  onChange,
  disabled,
  loading,
}: {
  images: Array<{ image_id: string; image_url?: string | null; order: number }>;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  loading: boolean;
}) {
  const orderedImages = [...images].sort((a, b) => a.order - b.order);
  const primaryImage = orderedImages[0];
  const selectedImageId = value || primaryImage?.image_id;

  return (
    <div>
      <AdminLabel>Imagem do Produto</AdminLabel>
      {loading ? (
        <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Carregando imagens...
        </div>
      ) : disabled ? (
        <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center text-sm text-muted-foreground">
          Selecione um Produto de referência para escolher a imagem.
        </div>
      ) : orderedImages.length === 0 ? (
        <div className="flex min-h-32 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center text-sm text-muted-foreground">
          <ImageIcon className="mb-2 size-5" />
          Este Produto não possui imagens disponíveis.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {orderedImages.map((image, index) => {
            const isPrimary = index === 0;
            const isSelected = selectedImageId === image.image_id;
            return (
              <button
                key={image.image_id}
                type="button"
                disabled={disabled}
                onClick={() => onChange(isPrimary ? "" : image.image_id)}
                aria-label={
                  isPrimary
                    ? "Usar imagem principal"
                    : `Usar imagem ${index + 1}`
                }
                className={cn(
                  "group relative overflow-hidden rounded-lg border bg-card text-left transition hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring",
                  isSelected
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-border",
                )}
              >
                <div className="aspect-[4/3] overflow-hidden bg-muted">
                  {image.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image.image_url}
                      alt={
                        isPrimary
                          ? "Imagem principal do Produto"
                          : `Imagem ${index + 1}`
                      }
                      className="size-full object-cover transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <ImageIcon className="size-6" />
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 px-2 py-1.5 text-xs">
                  <span className="truncate font-medium">
                    {isPrimary ? "Imagem principal" : `Imagem ${index + 1}`}
                  </span>
                  {isSelected && (
                    <Check className="size-4 shrink-0 text-primary" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NotFoundState({ message }: { message: string }) {
  return (
    <div className="flex min-h-48 items-center justify-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

function LoadErrorState({ status }: { status: number }) {
  if (status === 401 || status === 403) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-2 text-sm">
        <p className="text-destructive">
          Sua sessão expirou ou não há permissão.
        </p>
        <Link
          className="text-primary underline"
          href={adminHref("/admin/login")}
        >
          Fazer login novamente
        </Link>
      </div>
    );
  }
  if (status === 404) return <NotFoundState message="Linha não encontrada." />;
  return (
    <div className="flex min-h-48 items-center justify-center text-sm text-destructive">
      Não foi possível carregar a linha. Tente novamente.
    </div>
  );
}
