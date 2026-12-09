"use client";

import type { Attribute, AttributeGroup, Template } from "@/api/stetsom/model";
import { BlockManager } from "@/app/admin/_components/crud/block-manager";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { PRODUCT_BLOCK_REGISTRY } from "@/app/admin/_components/crud/product-block-registry";
import { cn } from "@/lib/utils";
import {
  FileText,
  Info,
  LayoutGrid,
  Rocket,
  Table2,
  type LucideIcon,
} from "lucide-react";
import {
  sectionToTarget,
  targetToSection,
  type EditorSection,
  type EditorTarget,
} from "./editor-target";
import {
  GeneralEditor,
  type CategoryOption,
  type LineOption,
} from "./general-editor";
import { StepFiles } from "./step-files";
import { StepPublish } from "./step-publish";
import { StepSpecs } from "./step-specs";
import type { WizardAction, WizardState } from "./wizard-store";

interface EditorPanelProps {
  state: WizardState;
  dispatch: React.Dispatch<WizardAction>;
  selection: EditorTarget;
  onSelectionChange: (target: EditorTarget) => void;
  categories: CategoryOption[];
  lines: LineOption[];
  attributes: Attribute[];
  attributeGroups: AttributeGroup[];
  templates: Template[];
  /** Stacked layout for form sections — true when the panel is narrow. */
  compact?: boolean;
  errors?: Record<string, string>;
  formMessage?: string;
  onClearError?: (path?: string) => void;
  timeZone?: string;
}

const NAV_ITEMS: { id: EditorSection; label: string; icon: LucideIcon }[] = [
  { id: "general", label: "Geral", icon: Info },
  { id: "specs", label: "Specs", icon: Table2 },
  { id: "files", label: "Arquivos", icon: FileText },
  { id: "blocks", label: "Blocos", icon: LayoutGrid },
  { id: "publish", label: "Publicar", icon: Rocket },
];

export function EditorPanel({
  state,
  dispatch,
  selection,
  onSelectionChange,
  categories,
  lines,
  attributes,
  attributeGroups,
  templates,
  compact = false,
  errors = {},
  formMessage,
  onClearError,
  timeZone = "America/Sao_Paulo",
}: EditorPanelProps) {
  const activeSection = targetToSection(selection);

  return (
    <div className="flex h-full flex-col overflow-hidden border-r">
      {/* Section navigator — replaces the old shell step tabs. */}
      <nav className="flex shrink-0 items-stretch gap-0.5 border-b border-border bg-card px-2 py-2">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id;
          const errorCount = Object.keys(errors).filter((path) =>
            id === "specs"
              ? path.startsWith("variants.")
              : id === "general"
                ? !path.startsWith("variants.")
                : false,
          ).length;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectionChange(sectionToTarget(id))}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 rounded-md px-1 py-1.5 text-2xs font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              <span className="inline-flex items-center gap-1">
                {label}
                {errorCount > 0 ? (
                  <span
                    className="text-destructive"
                    aria-label={`${errorCount} erros`}
                  >
                    •{errorCount}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="@container min-h-0 flex-1 overflow-y-auto p-3">
        <AdminFieldError message={formMessage} />
        {activeSection === "general" && (
          <GeneralEditor
            state={state}
            dispatch={dispatch}
            categories={categories}
            lines={lines}
            compact={compact}
            selection={selection}
            errors={errors}
            onClearError={onClearError}
          />
        )}
        {activeSection === "specs" && (
          <StepSpecs
            state={state}
            dispatch={dispatch}
            attributes={attributes}
            attributeGroups={attributeGroups}
            templates={templates}
            compact={compact}
            selection={selection}
            onRequestTarget={onSelectionChange}
            errors={errors}
            onClearError={onClearError}
          />
        )}
        {activeSection === "files" && (
          <StepFiles
            state={state}
            dispatch={dispatch}
            compact={compact}
            selection={selection}
          />
        )}
        {activeSection === "blocks" && (
          <BlockManager
            registry={PRODUCT_BLOCK_REGISTRY}
            value={state.blocks}
            onChange={(blocks) => dispatch({ type: "set_blocks", blocks })}
            addLabel="Adicione um bloco"
            selectedId={selection.kind === "block" ? selection.blockId : null}
            onSelectChange={(id) =>
              onSelectionChange(
                id ? { kind: "block", blockId: id } : { kind: "blocks" },
              )
            }
            menuOpen={selection.kind === "addBlock"}
            onMenuOpenChange={(open) => {
              onSelectionChange(
                open
                  ? { kind: "addBlock", index: state.blocks.length }
                  : { kind: "blocks" },
              );
            }}
            insertIndex={selection.kind === "addBlock" ? selection.index : null}
          />
        )}
        {activeSection === "publish" && (
          <StepPublish
            state={state}
            dispatch={dispatch}
            compact={compact}
            timeZone={timeZone}
          />
        )}
      </div>
    </div>
  );
}
