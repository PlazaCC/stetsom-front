"use client";
import { adminHref } from "@/lib/admin-url";

import { useGetApiAuthMe } from "@/api/stetsom";
import type { CmsProductDetailPayload } from "@/api/stetsom/model";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminProductWizardFooterSkeleton,
  AdminProductWizardSkeleton,
} from "@/app/admin/_components/crud/admin-skeletons";
import { DraftRestoreBanner } from "@/app/admin/_components/crud/draft-restore-banner";
import { EditorFooter } from "@/app/admin/_components/crud/editor-footer";
import { ProductWizardStepSuccess } from "@/app/admin/_components/product-wizard-step-success";
import { Eye, Rocket, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useReducer, useState } from "react";
import { buildPreviewModel } from "./build-preview-model";
import { EditorPanel } from "./editor-panel";
import { escapeTarget, type EditorTarget } from "./editor-target";
import { PreviewCanvas } from "./preview-canvas";
import { ProductEditorLayout } from "./product-editor-layout";
import { useWizardDraft } from "./use-wizard-draft";
import { useWizardMutations } from "./use-wizard-mutations";
import { initWizardState, wizardReducer } from "./wizard-store";

interface ProductWizardProps {
  initial?: CmsProductDetailPayload;
  mode: "create" | "edit";
}

export function ProductWizard({ initial, mode }: ProductWizardProps) {
  const profile = useGetApiAuthMe();
  if (profile.isLoading) {
    return (
      <AdminPageLayout footer={<AdminProductWizardFooterSkeleton />}>
        <AdminProductWizardSkeleton />
      </AdminPageLayout>
    );
  }
  return (
    <ProductWizardEditor
      initial={initial}
      mode={mode}
      timeZone={profile.data?.time_zone ?? "America/Sao_Paulo"}
    />
  );
}

function ProductWizardEditor({
  initial,
  mode,
  timeZone,
}: ProductWizardProps & { timeZone: string }) {
  const router = useRouter();
  const [state, dispatch] = useReducer(wizardReducer, undefined, () =>
    initWizardState(mode, initial, timeZone),
  );

  // What the contextual panel is focused on. Driven by clicks in the preview
  // (intents) and by the panel's own section navigator.
  const [selection, setSelection] = useState<EditorTarget>({ kind: "general" });
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");

  const {
    categories,
    lines,
    templates,
    attributes,
    attributeGroups,
    isSaving,
    deleteMutation,
    publishedResult,
    setPublishedResult,
    handleSaveDraft,
    handlePublish,
    handleDelete,
    handlePreview,
    formErrors,
  } = useWizardMutations(mode, state, dispatch);

  const localDraft = useWizardDraft(state, dispatch, {
    deleted: deleteMutation.isSuccess,
  });

  useEffect(() => {
    if (formErrors.firstPath?.startsWith("variants.")) {
      window.setTimeout(() => setSelection({ kind: "specs" }), 0);
    }
  }, [formErrors.firstPath]);

  // Escape backs out one drill-in level. Covers focus in the panel; the preview
  // frame handles Escape for clicks on the canvas.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSelection((s) => escapeTarget(s));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (publishedResult) {
    return (
      <ProductWizardStepSuccess
        result={publishedResult}
        mode={mode}
        onContinueEditing={() => setPublishedResult(null)}
      />
    );
  }

  const hasSaved = !!state.productId;
  const isNewProduct = !hasSaved;
  const isPersistedDraft = hasSaved && state.status === "DRAFT";
  const previewModel = buildPreviewModel(
    state,
    categories,
    attributes,
    attributeGroups,
  );

  return (
    <AdminPageLayout
      contentClassName="overflow-hidden p-0"
      header={
        localDraft.draft && (
          <DraftRestoreBanner
            savedAt={localDraft.draft.savedAt}
            changedSince={localDraft.changedSince}
            onRestore={localDraft.restore}
            onDiscard={localDraft.discard}
          />
        )
      }
      footer={
        <EditorFooter
          onBack={() => router.push(adminHref("/admin/produtos"))}
          previewAction={
            hasSaved
              ? {
                  key: "preview",
                  label: "Visualizar",
                  icon: Eye,
                  onClick: handlePreview,
                }
              : undefined
          }
          secondaryAction={
            isNewProduct
              ? {
                  key: "save-draft",
                  label: "Salvar rascunho",
                  icon: Save,
                  onClick: handleSaveDraft,
                  isLoading: isSaving,
                  variant: "draft",
                }
              : undefined
          }
          extraMenuActions={
            isPersistedDraft
              ? [
                  {
                    key: "publish",
                    label: "Publicar",
                    icon: Rocket,
                    onClick: handlePublish,
                    isLoading: isSaving,
                    variant: "success",
                  },
                ]
              : hasSaved
                ? [
                    {
                      key: "move-to-draft",
                      label: "Alterar para rascunho",
                      icon: Save,
                      onClick: handleSaveDraft,
                      isLoading: isSaving,
                      variant: "draft",
                    },
                  ]
                : undefined
          }
          deleteAction={
            state.productId
              ? {
                  label: "Excluir produto",
                  confirmTitle: `Excluir "${state.name.pt}"?`,
                  confirmDescription:
                    "O produto será removido permanentemente. Esta ação não pode ser desfeita.",
                  confirmLabel: "Sim, excluir",
                  onConfirm: handleDelete,
                  isLoading: deleteMutation.isPending,
                }
              : undefined
          }
          onPrimary={isPersistedDraft ? handleSaveDraft : handlePublish}
          primaryLabel={
            isNewProduct
              ? "Publicar"
              : isPersistedDraft
                ? "Salvar rascunho"
                : "Salvar alterações"
          }
          primaryVariant={
            isNewProduct ? "success" : isPersistedDraft ? "draft" : "default"
          }
          isPrimaryLoading={isSaving}
        />
      }
    >
      <ProductEditorLayout
        device={device}
        preview={
          <PreviewCanvas
            model={previewModel}
            selection={selection}
            onIntent={setSelection}
            device={device}
            onDeviceChange={setDevice}
          />
        }
        panel={
          <EditorPanel
            state={state}
            timeZone={timeZone}
            dispatch={dispatch}
            selection={selection}
            onSelectionChange={setSelection}
            categories={categories}
            lines={lines}
            attributes={attributes}
            attributeGroups={attributeGroups}
            templates={templates}
            compact={device === "desktop"}
            errors={formErrors.errors}
            formMessage={formErrors.formMessage}
            onClearError={formErrors.clear}
          />
        }
      />
    </AdminPageLayout>
  );
}
