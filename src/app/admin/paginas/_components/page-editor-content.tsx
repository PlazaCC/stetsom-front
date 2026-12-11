"use client";
import { adminHref } from "@/lib/admin-url";

import {
  getGetApiPagesSlugCmsQueryKey,
  getGetApiPagesSlugQueryKey,
  getGetApiConfigQueryKey,
  getApiProducts,
  getApiLibraryId,
  getApiProductsAdminId,
  patchApiPagesSlugBlocksBlockId,
  postApiPagesSlugBlocks,
  useGetApiBanners,
  useGetApiBannersActive,
  useGetApiContactDepartments,
  useGetApiPagesSlugCms,
  useGetApiPartnerLocations,
  useGetApiPagesSlug,
  useGetApiCategoriesAdmin,
  useGetApiProducts,
  useGetApiConfig,
} from "@/api/stetsom";
import { useGetApiFaqs } from "@/api/stetsom/endpoints/faq-public/faq-public";
import { useGetApiDownloadsCategories } from "@/api/stetsom/endpoints/downloads-public/downloads-public";
import { patchApiConfig } from "@/api/stetsom/endpoints/config/config";
import type { PageBlock } from "@/api/stetsom/model";
import { SetRouteLabel } from "@/app/admin/_components/admin-route-meta";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { AdminInlineSkeleton } from "@/app/admin/_components/crud/admin-skeletons";
import { DraftRestoreBanner } from "@/app/admin/_components/crud/draft-restore-banner";
import {
  EditorSectionNav,
  type NavItem,
} from "@/app/admin/_components/crud/editor-section-nav";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { ProductEditorLayout } from "@/app/admin/_components/product-wizard/product-editor-layout";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { clearLocalDraft } from "@/hooks/use-local-draft";
import { useApiFormErrors } from "@/lib/forms/api-form-errors";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  Info,
  LayoutTemplate,
  Megaphone,
  Package,
  Pointer,
  Plus,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { BannersSummaryPanel } from "./banners-summary-panel";
import { WarrantyFloatPanel } from "./warranty-float-panel";
import { buildPagePreviewModel } from "./build-page-preview-model";
import type { FeaturedTabDraft } from "./featured-tabs-validation";
import { hasInvalidFeaturedTabs } from "./featured-tabs-validation";
import { PAGE_LABELS, PAGE_PUBLIC_HREFS } from "./page-constants";
import type { PageEditorTarget } from "./page-editor-target";
import { PagePreviewCanvas } from "./page-preview-canvas";
import {
  findSectionDef,
  getPageSections,
  getSectionNavEntries,
  sectionIdOfTarget,
  toNavTarget,
} from "./section-field-spec";
import { hasInvalidFields } from "./section-field-validation";
import { SectionFormRenderer } from "./section-form-renderer";
import {
  sectionDraftKey,
  useSectionLocalDraft,
} from "./use-section-local-draft";

const BANNERS_TARGET = "__banners__";
const WARRANTY_FLOAT_TARGET = "__warranty_float__";
type SocialFeedConfigInput = NonNullable<
  Parameters<typeof patchApiConfig>[0]["social_feed"]
>;
type Device = "mobile" | "desktop";

interface PageEditorContentProps {
  pageId: string;
}

export function PageEditorContent({
  pageId,
}: Readonly<PageEditorContentProps>) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const toast = useAdminToast();
  const socialFeedFormErrors = useApiFormErrors();
  const sectionFormErrors = useApiFormErrors();
  const { data: page, isLoading } = useGetApiPagesSlugCms(pageId);
  const { data: publicPage } = useGetApiPagesSlug(
    pageId,
    { locale: "pt" },
    {
      query: {
        initialData: {
          id: "",
          slug: pageId,
          title: "",
          blocks: [],
          updated_at: "",
        },
        enabled: !!pageId,
      },
    },
  );

  const isHome = pageId === "home";
  const isSupport = pageId === "support";
  const isCatalog = pageId === "catalog";
  const { data: adminConfig } = useGetApiConfig();

  const { data: activeBannersRes } = useGetApiBannersActive(
    { locale: "pt" },
    { query: { enabled: isHome } },
  );
  const {
    data: allBannersRes,
    isLoading: areBannersLoading,
    isError: areBannersError,
  } = useGetApiBanners(undefined, { query: { enabled: isHome } });
  const { data: serviceCenters = [] } = useGetApiPartnerLocations(undefined, {
    query: { enabled: isSupport },
  });
  const { data: departments = [] } = useGetApiContactDepartments(
    { locale: "pt" },
    { query: { enabled: isSupport } },
  );
  const { data: faqItems = [] } = useGetApiFaqs();
  const { data: downloadCategories } = useGetApiDownloadsCategories(undefined, {
    query: { enabled: isSupport },
  });
  const { data: previewCategories = [] } = useGetApiCategoriesAdmin({
    query: { enabled: isHome },
  });
  const { data: previewProducts } = useGetApiProducts(
    {
      locale: "pt",
      sort: "newest",
      page: 1,
      pageSize: 100,
    },
    { query: { enabled: isHome } },
  );

  const [localBlocks, setLocalBlocks] = useState<PageBlock[] | null>(null);
  const [selection, setSelection] = useState<PageEditorTarget>(null);
  const [sectionDraft, setSectionDraft] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [sectionFormVersion, setSectionFormVersion] = useState(0);
  const [device, setDevice] = useState<Device>("mobile");
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showSectionErrors, setShowSectionErrors] = useState(false);
  const [warrantyFloatSave, setWarrantyFloatSave] = useState<
    (() => void) | null
  >(null);
  const [warrantyFloatDirty, setWarrantyFloatDirty] = useState(false);
  const [warrantyFloatPending, setWarrantyFloatPending] = useState(false);
  const handleWarrantyFloatStateChange = useCallback(
    ({
      save,
      dirty,
      isPending,
    }: {
      save: () => void;
      dirty: boolean;
      isPending: boolean;
    }) => {
      setWarrantyFloatSave(() => save);
      setWarrantyFloatDirty(dirty);
      setWarrantyFloatPending(isPending);
    },
    [],
  );

  const blocks =
    localBlocks ??
    (page?.blocks ?? []).slice().sort((a, b) => a.order - b.order);

  const label = page?.title?.pt ?? PAGE_LABELS[pageId] ?? pageId;
  const publicHref = PAGE_PUBLIC_HREFS[pageId] ?? `/${pageId}`;

  const presentIds = new Set(blocks.map((b) => b.section_id));
  const missingDefs = getPageSections(pageId).filter(
    (def) => !presentIds.has(def.section_id),
  );

  // A tab is a section, or one view of it (`values:bases`); see SectionView.
  const navEntries = getSectionNavEntries(
    pageId,
    blocks.map((b) => b.section_id),
  );
  const selectedEntry =
    selection && selection !== BANNERS_TARGET
      ? navEntries.find((entry) => entry.id === selection)
      : undefined;
  const selectedBlock =
    selection && selection !== BANNERS_TARGET
      ? blocks.find((b) => b.section_id === sectionIdOfTarget(selection))
      : undefined;
  const selectedDef = selectedEntry?.def;
  const selectedFields = selectedEntry?.fields ?? [];
  const isSocialSection = selectedDef?.section_id === "social";
  const sharedSocialFeed = adminConfig?.social_feed as
    | Record<string, unknown>
    | undefined;
  const selectedSectionData = isSocialSection
    ? sharedSocialFeed
    : selectedBlock?.data;

  const knownSectionIds = new Set(navEntries.map((e) => e.section_id));
  const navItems: NavItem[] = [
    ...(isHome
      ? [{ id: BANNERS_TARGET, label: "Banners", icon: Megaphone }]
      : []),
    ...(isHome
      ? [
          {
            id: WARRANTY_FLOAT_TARGET,
            label: "Botão flutuante",
            icon: ShieldCheck,
          },
        ]
      : []),
    ...navEntries.map((entry) => ({
      id: entry.id,
      label: entry.label,
      icon: entry.icon,
    })),
    // Stored sections without a spec still get a tab (with no editor).
    ...blocks
      .filter((b) => !knownSectionIds.has(b.section_id))
      .map((b) => ({
        id: b.section_id,
        label: b.section_id,
        icon: LayoutTemplate,
      })),
  ];

  function invalidate() {
    setLocalBlocks(null);
    return queryClient.invalidateQueries({
      queryKey: getGetApiPagesSlugCmsQueryKey(pageId),
    });
  }

  function selectSection(target: PageEditorTarget) {
    const nextSelection =
      target && target !== BANNERS_TARGET
        ? toNavTarget(pageId, target)
        : target;

    // Clicking the section already being edited in the live preview must not
    // discard the unsaved draft. Only a real navigation clears this panel's
    // transient state.
    if (nextSelection === selection) return;

    setSelection(nextSelection);
    setSectionDraft(null);
    setShowAddPanel(false);
    setShowSectionErrors(false);
    sectionFormErrors.clear();
    socialFeedFormErrors.clear();
    setWarrantyFloatSave(null);
    setWarrantyFloatDirty(false);
    setWarrantyFloatPending(false);
  }

  const addMutation = useMutation({
    mutationFn: (sectionId: string) => {
      const def = findSectionDef(pageId, sectionId);
      return postApiPagesSlugBlocks(pageId, {
        section_id: sectionId,
        type: def?.type ?? "TEXT",
        order: blocks.length,
      });
    },
    onSuccess: (created) => {
      invalidate();
      selectSection(created.section_id);
    },
    onError: (error) =>
      toast.apiError(error, "Não foi possível adicionar a seção"),
  });

  const saveSectionMutation = useMutation({
    mutationFn: ({
      blockId,
      data,
    }: {
      blockId: string;
      data: Record<string, unknown>;
    }) => patchApiPagesSlugBlocksBlockId(pageId, blockId, { data }),
    onSuccess: (savedBlock, { blockId }) => {
      sectionFormErrors.clear();
      clearLocalDraft(sectionDraftKey(pageId, blockId));
      queryClient.setQueryData<typeof page>(
        getGetApiPagesSlugCmsQueryKey(pageId),
        (current) =>
          current && {
            ...current,
            blocks: current.blocks.map((block) =>
              block.block_id === blockId ? savedBlock : block,
            ),
          },
      );
      invalidate();
      setSectionDraft(null);
      setSectionFormVersion((version) => version + 1);
      setShowSectionErrors(false);
    },
    onError: (error) => {
      sectionFormErrors.capture(error);
      toast.apiError(error, "Não foi possível salvar a seção");
    },
  });

  const saveSocialFeedMutation = useMutation({
    mutationFn: (data: SocialFeedConfigInput) =>
      patchApiConfig({ social_feed: data }),
    onSuccess: async (config) => {
      clearLocalDraft("config:social_feed");
      socialFeedFormErrors.clear();
      queryClient.setQueryData(getGetApiConfigQueryKey(), config);
      setSectionDraft(null);
      setSectionFormVersion((version) => version + 1);
      setShowSectionErrors(false);
      await Promise.all(
        ["home", "about"].map((slug) =>
          queryClient.invalidateQueries({
            queryKey: getGetApiPagesSlugQueryKey(slug),
          }),
        ),
      );
    },
    onError: (error) => {
      socialFeedFormErrors.capture(error);
      toast.apiError(error, "Não foi possível salvar as mídias sociais");
    },
  });

  const localDraft = useSectionLocalDraft(
    pageId,
    selectedBlock,
    sectionDraft,
    setSectionDraft,
    isSocialSection
      ? { key: "config:social_feed", data: sharedSocialFeed }
      : undefined,
  );

  const draftInvalid =
    !!sectionDraft &&
    !!selectedDef &&
    hasInvalidFields(selectedFields, sectionDraft);

  function handleSaveSection() {
    if (!selectedBlock || !sectionDraft || draftInvalid) return;
    if (selectedDef && hasInvalidFeaturedTabs(selectedFields, sectionDraft)) {
      setShowSectionErrors(true);
      toast.error(
        "Não foi possível salvar a seção",
        "Há abas sem categoria ou sem produtos. Adicione ao menos 1 produto em cada aba ou remova a aba.",
      );
      return;
    }
    if (isSocialSection) {
      saveSocialFeedMutation.mutate(
        sectionDraft as unknown as SocialFeedConfigInput,
      );
    } else {
      saveSectionMutation.mutate({
        blockId: selectedBlock.block_id,
        data: sectionDraft,
      });
    }
  }

  const effectiveBlocks = blocks.map((block) => {
    if (block.section_id === "social") {
      return {
        ...block,
        data:
          isSocialSection && sectionDraft
            ? sectionDraft
            : (sharedSocialFeed ?? {}),
      };
    }
    return selectedBlock?.block_id === block.block_id && sectionDraft
      ? { ...block, data: sectionDraft }
      : block;
  });

  const featuredDraft = effectiveBlocks.find(
    (block) => block.section_id === "featured",
  )?.data;
  const featuredTabs = Array.isArray(featuredDraft?.tabs)
    ? (featuredDraft.tabs as FeaturedTabDraft[])
    : [];
  const coverIds = [
    ...new Set(
      featuredTabs.flatMap((tab) =>
        (tab.covers ?? []).map((cover) => cover.cover_library_id),
      ),
    ),
  ];
  const coverResults = useQueries({
    queries: coverIds.map((id) => ({
      queryKey: ["/api/library", id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getApiLibraryId(id, signal),
      enabled: isHome,
    })),
  });
  const coverUrls = Object.fromEntries(
    coverIds.flatMap((id, index) => {
      const asset = coverResults[index]?.data;
      return asset && asset.type === "FEATURED_PRODUCT_COVER"
        ? [
            [
              id,
              asset.versions.find(
                (version) => version.version_id === asset.current_version_id,
              )?.file_url ?? "",
            ],
          ]
        : [];
    }),
  );
  const categoryResults = useQueries({
    queries: previewCategories.map((category) => ({
      queryKey: ["featured-preview-products", category.id, category.slug.pt],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getApiProducts(
          {
            category: category.slug.pt,
            locale: "pt",
            sort: "newest",
            page: 1,
            pageSize: 5,
          },
          signal,
        ),
      enabled: isHome,
    })),
  });
  const categoryProducts = Object.fromEntries(
    previewCategories.map((category, index) => [
      category.id,
      categoryResults[index]?.data?.items ?? [],
    ]),
  );

  const selectedIds = [
    ...new Set(featuredTabs.flatMap((tab) => tab.product_ids ?? [])),
  ];
  const selectedResults = useQueries({
    queries: selectedIds.map((id) => ({
      queryKey: ["featured-product", id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getApiProductsAdminId(id, signal),
      enabled: isHome,
    })),
  });
  const selectedProducts = selectedResults.flatMap((result) => {
    const product = result.data?.product;
    const category = result.data?.category;
    if (
      !product ||
      !category ||
      product.status !== "PUBLISHED" ||
      product.is_discontinued ||
      (product.available_locales.length > 0 &&
        !product.available_locales.includes("pt"))
    )
      return [];
    const primary = [...product.images].sort((a, b) => a.order - b.order)[0];
    return [
      {
        id: product.id,
        sku: product.sku ?? null,
        slug: product.slug,
        name: product.name.pt,
        category: category.name.pt,
        category_id: product.category_id,
        line: null,
        available_locales: product.available_locales,
        thumbnail_url: primary?.image_url ?? null,
        highlight_url:
          product.images.find((image) => image.is_highlight)?.image_url ??
          primary?.image_url ??
          null,
        status: product.status,
        is_discontinued: product.is_discontinued,
        is_export: product.is_export,
        highlighted_specs: product.highlight_attributes.map((attribute_id) => ({
          attribute_id,
        })),
        variants: product.variants.map((variant) => variant.name),
      },
    ];
  });

  const previewModel = buildPagePreviewModel(
    pageId,
    effectiveBlocks,
    activeBannersRes?.items ?? [],
    serviceCenters,
    departments,
    publicPage?.blocks,
    faqItems,
    previewCategories.map((category) => ({
      id: category.id,
      name: category.name.pt,
      slug: category.slug.pt,
      localized_slugs: category.slug,
      all_products_cover_url: null,
      lines: category.lines.map((line) => ({
        line_id: line.line_id,
        name: line.name.pt,
        slug: line.slug.pt,
        localized_slugs: line.slug,
        order: line.order,
        cover_url: null,
        product_count: 0,
      })),
      order: category.order,
      created_at: category.created_at,
      updated_at: category.updated_at,
    })),
    previewProducts?.items ?? [],
    adminConfig?.warranty_float
      ? {
          enabled: adminConfig.warranty_float.enabled,
          label: adminConfig.warranty_float.label.pt,
          href: adminConfig.warranty_float.href.pt,
          visible_on: adminConfig.warranty_float.visible_on,
        }
      : undefined,
    categoryProducts,
    coverUrls,
    selectedProducts,
  );

  return (
    <AdminPageLayout
      contentClassName="overflow-clip p-0"
      footer={
        <EditorFooter
          onBack={() => router.push(adminHref("/admin/paginas"))}
          backLabel="← Voltar"
          previewAction={
            selectedBlock
              ? {
                  key: "preview",
                  label: "Ver no site",
                  icon: ExternalLink,
                  onClick: () => window.open(publicHref, "_blank", "noopener"),
                }
              : undefined
          }
          onPrimary={
            selection === BANNERS_TARGET
              ? () => selectSection(null)
              : selection === WARRANTY_FLOAT_TARGET
                ? (warrantyFloatSave ?? (() => {}))
                : selectedBlock
                  ? handleSaveSection
                  : () => {}
          }
          primaryLabel={
            selection === BANNERS_TARGET
              ? "Concluído"
              : selection === WARRANTY_FLOAT_TARGET
                ? warrantyFloatPending
                  ? "Salvando..."
                  : "Salvar alterações"
                : isSocialSection
                  ? saveSocialFeedMutation.isPending
                    ? "Salvando..."
                    : "Salvar alterações"
                  : saveSectionMutation.isPending
                    ? "Salvando..."
                    : "Salvar alterações"
          }
          isPrimaryLoading={
            selection === WARRANTY_FLOAT_TARGET
              ? warrantyFloatPending
              : isSocialSection
                ? saveSocialFeedMutation.isPending
                : saveSectionMutation.isPending
          }
          isPrimaryDisabled={
            selection === BANNERS_TARGET
              ? false
              : selection === WARRANTY_FLOAT_TARGET
                ? !warrantyFloatDirty || warrantyFloatPending
                : !sectionDraft ||
                  draftInvalid ||
                  (isSocialSection && !sharedSocialFeed)
          }
        />
      }
    >
      <SetRouteLabel label={label} />
      <ProductEditorLayout
        device={device}
        preview={
          previewModel && (
            <PagePreviewCanvas
              model={previewModel}
              selection={selection}
              onIntent={(target) => target && selectSection(target)}
              device={device}
              onDeviceChange={setDevice}
            />
          )
        }
        panel={
          <div className="flex h-full flex-col overflow-clip">
            <EditorSectionNav
              items={navItems}
              activeId={selection}
              onSelect={(id) => selectSection(id as PageEditorTarget)}
              addItem={
                missingDefs.length > 0
                  ? {
                      label: "Nova",
                      onAdd: () => setShowAddPanel(!showAddPanel),
                    }
                  : undefined
              }
            />

            <div className="@container min-h-0 flex-1 overflow-y-auto p-3">
              {showAddPanel ? (
                <div className="space-y-1.5">
                  <p className="mb-2 text-2xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Seções disponíveis
                  </p>
                  {missingDefs.map((def) => {
                    const Icon = def.icon;
                    return (
                      <button
                        key={def.section_id}
                        type="button"
                        disabled={addMutation.isPending}
                        onClick={() => addMutation.mutate(def.section_id)}
                        className="flex w-full items-center gap-3 rounded-md border border-dashed border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-primary disabled:opacity-50"
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                          <Icon className="size-4" />
                        </div>
                        <span className="text-sm font-medium text-foreground">
                          {def.label}
                        </span>
                        <Plus className="ml-auto size-4 text-primary" />
                      </button>
                    );
                  })}
                </div>
              ) : isLoading ? (
                <AdminInlineSkeleton />
              ) : selection === WARRANTY_FLOAT_TARGET ? (
                <WarrantyFloatPanel
                  onStateChange={handleWarrantyFloatStateChange}
                />
              ) : selection === BANNERS_TARGET ? (
                <BannersSummaryPanel
                  banners={allBannersRes?.items ?? []}
                  isLoading={areBannersLoading}
                  isError={areBannersError}
                />
              ) : selectedBlock ? (
                <>
                  {localDraft.draft && (
                    <DraftRestoreBanner
                      className="mb-4 rounded-md border"
                      savedAt={localDraft.draft.savedAt}
                      changedSince={localDraft.changedSince}
                      onRestore={() => {
                        localDraft.restore();
                        setSectionFormVersion((version) => version + 1);
                      }}
                      onDiscard={localDraft.discard}
                    />
                  )}
                  {selectedEntry?.description && (
                    <p className="mb-4 text-sm text-muted-foreground">
                      {selectedEntry.description}
                    </p>
                  )}
                  {selectedDef?.autoNote && (
                    <div className="mb-4 flex items-start gap-3 rounded-md border border-border bg-muted/40 px-4 py-3">
                      <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        {selectedDef.autoNote}
                      </p>
                    </div>
                  )}
                  {selectedDef ? (
                    <>
                      {isSupport &&
                        selectedBlock.section_id === "documentation" && (
                          <div className="mb-5 rounded-md border border-border bg-muted/30 p-4">
                            <p className="text-sm font-semibold text-foreground">
                              Conteúdo publicado
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Os arquivos são vinculados aos produtos e
                              gerenciados na Biblioteca.
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {(downloadCategories?.items ?? []).map((item) => (
                                <Link
                                  key={item.category}
                                  href={adminHref(
                                    `/admin/biblioteca?types=${item.category}`,
                                  )}
                                  className="rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                                >
                                  {item.category} ({item.count})
                                </Link>
                              ))}
                              <Link
                                href={adminHref("/admin/biblioteca")}
                                className="rounded border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                              >
                                Abrir biblioteca
                              </Link>
                            </div>
                          </div>
                        )}
                      <SectionFormRenderer
                        key={`${pageId}:${selectedBlock.block_id}:${selection}:${sectionFormVersion}`}
                        fields={selectedFields}
                        data={sectionDraft ?? selectedSectionData ?? {}}
                        onChange={(data) => {
                          if (isSocialSection) socialFeedFormErrors.clear();
                          else sectionFormErrors.clear();
                          setSectionDraft(data);
                        }}
                        showErrors={showSectionErrors}
                        serverErrors={
                          isSocialSection
                            ? socialFeedFormErrors.errors
                            : undefined
                        }
                        errorPathPrefix={
                          isSocialSection ? "social_feed" : undefined
                        }
                        onClearServerError={socialFeedFormErrors.clear}
                      />
                      <AdminFieldError
                        message={
                          isSocialSection
                            ? socialFeedFormErrors.formMessage
                            : sectionFormErrors.formMessage
                        }
                      />
                      {!isSocialSection &&
                        Object.entries(sectionFormErrors.errors).map(
                          ([path, message]) => (
                            <AdminFieldError
                              key={path}
                              message={`${path}: ${message}`}
                            />
                          ),
                        )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Esta seção não possui editor configurado.
                    </p>
                  )}
                </>
              ) : isCatalog ? (
                // The catalog page has no CMS sections: its content is the
                // product catalog itself, so point editors to where it lives.
                <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground">
                  <Package className="mb-4 size-16" />
                  <p className="text-base font-medium">
                    Os produtos são editados no Catálogo
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground/70">
                    Esta página lista os produtos publicados. Para cadastrar ou
                    editar um produto, abra Catálogo › Produtos.
                  </p>
                  <div className="mt-6 flex items-center gap-2">
                    <Link
                      href={publicHref}
                      target="_blank"
                      className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      Ver no site
                    </Link>
                    <Link
                      href={adminHref("/admin/produtos")}
                      className="rounded-md bg-foreground px-3 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-80"
                    >
                      Gerenciar produtos
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                  <Pointer className="mb-4 size-16" />
                  <p className="text-base font-medium">
                    Selecione uma seção para editar
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground/70">
                    Clique em uma seção na barra acima ou no preview ao lado
                  </p>
                </div>
              )}
            </div>
          </div>
        }
      />
    </AdminPageLayout>
  );
}
