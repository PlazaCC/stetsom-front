"use client";

import { I18nInput } from "@/app/admin/_components/crud/i18n-input";
import { AvailableLocalesField } from "@/app/admin/_components/crud/available-locales-field";
import {
  AdminInput,
  AdminLabel,
} from "@/app/admin/_components/crud/admin-input";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Field, FieldContent, FieldLabel } from "@/components/ui/field";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { GripVertical, Info } from "lucide-react";
import { useEffect, useRef } from "react";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { ImageGuidance } from "@/app/admin/_components/crud/image-guidance";
import { ImageGallery } from "./image-gallery";
import type { WizardAction, WizardImage, WizardState } from "./wizard-store";
import type { EditorTarget } from "./editor-target";

export interface CategoryOption {
  id: string;
  name: string;
}

export interface LineOption {
  id: string;
  name: string;
  category_id: string;
}

interface GeneralEditorProps {
  state: WizardState;
  dispatch: React.Dispatch<WizardAction>;
  categories: CategoryOption[];
  lines: LineOption[];
  compact?: boolean;
  selection?: EditorTarget;
  errors?: Record<string, string>;
  onClearError?: (path?: string) => void;
}

interface EntityComboboxProps<T extends { id: string; name: string }> {
  label: string;
  items: T[];
  value: T | null;
  onValueChange: (value: T | null) => void;
  placeholder: string;
  emptyMessage: string;
  disabled?: boolean;
  /** Remounts the combobox (clearing its internal input) when this changes. */
  resetKey?: string;
  required?: boolean;
  error?: string;
  onClearError?: () => void;
  editorField?: string;
}

function EntityCombobox<T extends { id: string; name: string }>({
  label,
  items,
  value,
  onValueChange,
  placeholder,
  emptyMessage,
  disabled,
  resetKey,
  required,
  error,
  onClearError,
  editorField,
}: EntityComboboxProps<T>) {
  return (
    <Field data-editor-field={editorField}>
      <FieldLabel>
        {label} {required ? <span className="text-destructive">*</span> : null}
      </FieldLabel>
      <FieldContent>
        <Combobox
          key={resetKey}
          items={items}
          value={value}
          itemToStringLabel={(item: T) => item.name}
          onValueChange={(next) => {
            onClearError?.();
            onValueChange(next);
          }}
        >
          <ComboboxInput placeholder={placeholder} disabled={disabled} />
          <ComboboxContent>
            <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
            <ComboboxList>
              {(item: T) => (
                <ComboboxItem key={item.id} value={item}>
                  {item.name}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <AdminFieldError message={error} />
      </FieldContent>
    </Field>
  );
}

export function GeneralEditor({
  state,
  dispatch,
  categories,
  lines,
  compact = false,
  selection,
  errors = {},
  onClearError,
}: GeneralEditorProps) {
  const titleControlRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const descriptionControlRef = useRef<HTMLInputElement | HTMLTextAreaElement>(
    null,
  );

  useEffect(() => {
    if (selection?.kind !== "general" || !selection.field) return;
    window.setTimeout(() => {
      const element = document.querySelector<HTMLElement>(
        `[data-editor-field="${CSS.escape(selection.field!)}"]`,
      );
      element?.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusTarget =
        selection.field === "title"
          ? titleControlRef.current
          : selection.field === "description"
            ? descriptionControlRef.current
            : element?.querySelector<HTMLElement>(
                "[data-editor-focus], input, textarea, button",
              );
      focusTarget?.focus({ preventScroll: true });
    }, 0);
  }, [selection]);

  const categoryLines = lines.filter(
    (l) => l.category_id === state.category_id,
  );
  const currentCategory =
    categories.find((c) => c.id === state.category_id) ?? null;
  const currentLine = categoryLines.find((l) => l.id === state.line_id) ?? null;

  return (
    <>
      <AvailableLocalesField
        value={state.available_locales}
        description="Escolha em quais idiomas o produto aparece. O nome precisa estar preenchido em cada idioma selecionado. Produtos de exportação podem ficar sem português."
        error={errors.available_locales}
        onChange={(available_locales) =>
          dispatch({ type: "patch_info", patch: { available_locales } })
        }
      />
      <div className="flex flex-col gap-4">
        <I18nInput
          label="Nome do produto"
          editorField="title"
          editorControlRef={(control) => {
            titleControlRef.current = control;
          }}
          fieldPath="name"
          required
          requiredLocale="any"
          availableLocales={state.available_locales}
          value={state.name}
          onChange={(name) => {
            onClearError?.("name");
            dispatch({ type: "patch_info", patch: { name } });
          }}
          placeholder="Ex: ST-4000EQ"
          invalid={{
            pt: Boolean(errors["name.pt"]),
            en: Boolean(errors["name.en"]),
            es: Boolean(errors["name.es"]),
          }}
        />
        <AdminFieldError
          message={errors["name.pt"] ?? errors["name.en"] ?? errors["name.es"]}
        />

        <div
          className={cn(
            "grid gap-4",
            compact
              ? "grid-cols-1"
              : "grid-cols-[repeat(auto-fit,minmax(200px,1fr))]",
          )}
        >
          <Field>
            <FieldLabel>EAN</FieldLabel>
            <FieldContent>
              <AdminInput
                value={state.sku}
                onChange={(e) => (
                  onClearError?.("sku"),
                  dispatch({
                    type: "patch_info",
                    patch: { sku: e.target.value },
                  })
                )}
                placeholder="Ex: 7891234567890"
              />
            </FieldContent>
          </Field>

          <Field>
            <FieldLabel>Slug (URL)</FieldLabel>
            <FieldContent>
              <AdminInput
                value={state.slug}
                onChange={(e) => (
                  onClearError?.("slug"),
                  dispatch({
                    type: "patch_info",
                    patch: { slug: e.target.value },
                  })
                )}
                placeholder="st-4000eq"
                aria-invalid={Boolean(errors.slug)}
              />
              <AdminFieldError message={errors.slug} />
            </FieldContent>
          </Field>
        </div>

        <I18nInput
          label="Descrição"
          editorField="description"
          editorControlRef={(control) => {
            descriptionControlRef.current = control;
          }}
          multiline
          availableLocales={state.available_locales}
          errors={{
            pt: errors["description.pt"],
            en: errors["description.en"],
            es: errors["description.es"],
          }}
          onClearError={(locale) => onClearError?.(`description.${locale}`)}
          value={state.description}
          onChange={(description) =>
            dispatch({ type: "patch_info", patch: { description } })
          }
          placeholder="Descrição do produto..."
        />

        <div
          data-editor-field="appLinks"
          className={cn(
            "grid gap-4",
            compact
              ? "grid-cols-1"
              : "grid-cols-[repeat(auto-fit,minmax(200px,1fr))]",
          )}
        >
          <Field>
            <FieldLabel>URL App Store</FieldLabel>
            <FieldContent>
              <AdminInput
                type="url"
                value={state.app_store_url}
                onChange={(e) =>
                  dispatch({
                    type: "patch_info",
                    patch: { app_store_url: e.target.value },
                  })
                }
                placeholder="https://apps.apple.com/..."
              />
            </FieldContent>
          </Field>

          <Field>
            <FieldLabel>URL Play Store</FieldLabel>
            <FieldContent>
              <AdminInput
                type="url"
                value={state.play_store_url}
                onChange={(e) =>
                  dispatch({
                    type: "patch_info",
                    patch: { play_store_url: e.target.value },
                  })
                }
                placeholder="https://play.google.com/..."
              />
            </FieldContent>
          </Field>
        </div>

        <div
          className={cn(
            "grid gap-4",
            compact
              ? "grid-cols-1"
              : "grid-cols-[repeat(auto-fit,minmax(150px,1fr))]",
          )}
        >
          <EntityCombobox
            label="Categoria"
            editorField="category"
            items={categories}
            value={currentCategory}
            onValueChange={(value) => (
              onClearError?.("category_id"),
              dispatch({
                type: "patch_info",
                patch: { category_id: value?.id ?? "" },
              })
            )}
            placeholder="Selecione uma categoria"
            emptyMessage="Nenhuma categoria encontrada."
            required
            error={errors.category_id}
            onClearError={() => onClearError?.("category_id")}
          />

          <EntityCombobox
            resetKey={state.category_id}
            label="Linha"
            editorField="line"
            items={categoryLines}
            value={currentLine}
            onValueChange={(value) =>
              dispatch({
                type: "patch_info",
                patch: { line_id: value?.id ?? "" },
              })
            }
            placeholder={
              categoryLines.length ? "Selecione uma linha" : "Nenhuma linha"
            }
            emptyMessage="Nenhuma linha encontrada."
            disabled={!categoryLines.length}
            error={errors.line_id}
            onClearError={() => onClearError?.("line_id")}
          />
        </div>

        <div className="flex flex-col gap-2" data-editor-field="images">
          <div className="flex items-center gap-2">
            <AdminLabel className="mb-0">Imagens</AdminLabel>
            <Tooltip>
              <TooltipTrigger>
                <Info className="size-3" />
              </TooltipTrigger>
              <TooltipContent>
                <span>
                  Para ordenar as imagens basta segurar e arrastar no ícone{" "}
                  <GripVertical className="inline size-3 align-middle" />
                </span>
              </TooltipContent>
            </Tooltip>
          </div>
          <ImageGuidance variant="gallery" />
          <ImageGallery
            images={state.images}
            onChange={(images: WizardImage[]) =>
              dispatch({ type: "set_images", images })
            }
          />
        </div>
      </div>
    </>
  );
}
