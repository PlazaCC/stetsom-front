"use client";

import { SortableList } from "@/app/admin/_components/crud/sortable-list";
import { AdminFieldError } from "@/app/admin/_components/crud/admin-field-error";
import { AdminConfirmDialog } from "@/app/admin/_components/crud/admin-confirm-dialog";
import { AdminInput as Input } from "@/app/admin/_components/crud/admin-input";
import { AdminTextarea as Textarea } from "@/app/admin/_components/crud/admin-input";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  Attribute,
  AttributeGroup,
  I18nString,
} from "@/api/stetsom/model";
import { cn } from "@/lib/utils";
import { reindexByOrder } from "@/lib/utils/reindex";
import { AlertTriangle, ArrowRightLeft, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { ToggleSwitch } from "./toggle-switch";
import { newSpec, type TemplateLayout, type WizardSpec } from "./wizard-store";

export type SpecLocale = "pt" | "en" | "es";

interface SpecTableProps {
  specs: WizardSpec[];
  attributes: Attribute[];
  attributeGroups: AttributeGroup[];
  /**
   * attribute_id → group_id of the product's template. When set, only the
   * template's attributes can be added, each under its template group.
   */
  templateLayout: TemplateLayout | null;
  maxHighlights: number;
  /** Locale edited across the whole table, chosen in the step header. */
  locale: SpecLocale;
  onChange: (specs: WizardSpec[]) => void;
  /** Tightens spacing when the editor panel is narrow. */
  compact?: boolean;
  variationIndex: number;
  focusAttributeId?: string;
  errors?: Record<string, string>;
  onClearError?: (path?: string) => void;
}

/**
 * One attribute and every line recorded for it. Multiple lines are the
 * entries of a matrix cell, rendered side by side on the site.
 */
interface AttributeRows {
  /** Attribute id, or the spec id while no attribute is chosen yet. */
  key: string;
  attribute_id: string;
  specs: WizardSpec[];
}

/** One section of the table: an attribute group and the attributes under it. */
interface GroupSection {
  /** Group id; empty for lines saved before groups existed. */
  group_id: string;
  rows: AttributeRows[];
}

type DeletionTarget =
  | { kind: "group"; groupId: string }
  | { kind: "attribute"; groupId: string; rowKey: string };

/**
 * Collapse the flat spec list into sections, in the order each group first
 * appears, and each section into one entry per attribute. Rows without an
 * attribute yet stay on their own so several can be pending at once.
 */
export function toSections(specs: WizardSpec[]): GroupSection[] {
  const sections: GroupSection[] = [];
  const sectionByGroup = new Map<string, GroupSection>();
  const rowsByKey = new Map<string, AttributeRows>();

  for (const spec of [...specs].sort((a, b) => a.order - b.order)) {
    let section = sectionByGroup.get(spec.group_id);
    if (!section) {
      section = { group_id: spec.group_id, rows: [] };
      sectionByGroup.set(spec.group_id, section);
      sections.push(section);
    }

    if (!spec.attribute_id) {
      section.rows.push({ key: spec.id, attribute_id: "", specs: [spec] });
      continue;
    }

    const rowKey = `${spec.group_id}:${spec.attribute_id}`;
    const existing = rowsByKey.get(rowKey);
    if (existing) {
      existing.specs.push(spec);
      continue;
    }
    const rows: AttributeRows = {
      key: spec.attribute_id,
      attribute_id: spec.attribute_id,
      specs: [spec],
    };
    rowsByKey.set(rowKey, rows);
    section.rows.push(rows);
  }

  return sections;
}

/** Back to a flat list: lines of a section stay contiguous, orders dense. */
export function flattenSections(sections: GroupSection[]): WizardSpec[] {
  return reindexByOrder(
    sections.flatMap((section) =>
      section.rows.flatMap((row) =>
        row.specs.map((spec) => ({ ...spec, group_id: section.group_id })),
      ),
    ),
  );
}

export function SpecTable({
  specs,
  attributes,
  attributeGroups,
  templateLayout,
  maxHighlights,
  locale,
  onChange,
  compact = false,
  variationIndex,
  focusAttributeId,
  errors = {},
  onClearError,
}: SpecTableProps) {
  const [deletionTarget, setDeletionTarget] = useState<DeletionTarget | null>(
    null,
  );
  const sections = toSections(specs);
  const allRows = sections.flatMap((s) => s.rows);

  // Highlighting is per attribute — the saved payload keeps a set of attribute
  // ids — so the budget counts attributes, not lines.
  const highlightCount = allRows.filter((r) =>
    r.specs.some((s) => s.highlighted),
  ).length;

  const usedAttributeIds = new Set(
    allRows.map((r) => r.attribute_id).filter(Boolean),
  );

  // With a template the table can only hold the template's groups; without
  // one any registered group can be added.
  const allowedGroupIds = templateLayout
    ? new Set(templateLayout.values())
    : new Set(attributeGroups.map((g) => g.id));
  const addableGroups = attributeGroups.filter(
    (g) =>
      allowedGroupIds.has(g.id) && !sections.some((s) => s.group_id === g.id),
  );

  function groupName(groupId: string) {
    return attributeGroups.find((g) => g.id === groupId)?.name.pt ?? "Grupo";
  }

  function commit(next: GroupSection[], clearStructuralErrors = true) {
    if (clearStructuralErrors) {
      onClearError?.(`variants.${variationIndex}.attributes`);
    }
    onChange(flattenSections(next));
  }

  function replaceSection(
    groupId: string,
    next: GroupSection | null,
    clearStructuralErrors = true,
  ) {
    commit(
      sections.flatMap((s) => {
        if (s.group_id !== groupId) return [s];
        return next && next.rows.length > 0 ? [next] : [];
      }),
      clearStructuralErrors,
    );
  }

  function replaceRows(
    section: GroupSection,
    key: string,
    next: AttributeRows | null,
  ) {
    replaceSection(
      section.group_id,
      {
        ...section,
        rows: section.rows.flatMap((r) => {
          if (r.key !== key) return [r];
          return next ? [next] : [];
        }),
      },
      false,
    );
  }

  /** Moves an attribute (all its lines) to another group, at the end. */
  function moveRows(from: GroupSection, row: AttributeRows, toGroupId: string) {
    const withoutRow = sections
      .map((s) =>
        s.group_id === from.group_id
          ? { ...s, rows: s.rows.filter((r) => r.key !== row.key) }
          : s,
      )
      .filter((s) => s.rows.length > 0);
    const target = withoutRow.find((s) => s.group_id === toGroupId);
    commit(
      target
        ? withoutRow.map((s) =>
            s === target ? { ...s, rows: [...s.rows, row] } : s,
          )
        : [...withoutRow, { group_id: toGroupId, rows: [row] }],
    );
  }

  function addSection(groupId: string) {
    commit([
      ...sections,
      {
        group_id: groupId,
        rows: [{ key: "", attribute_id: "", specs: [newSpec(0, groupId)] }],
      },
    ]);
  }

  const deletingGroup =
    deletionTarget?.kind === "group"
      ? sections.find((section) => section.group_id === deletionTarget.groupId)
      : undefined;
  const deletingAttribute =
    deletionTarget?.kind === "attribute"
      ? (() => {
          const section = sections.find(
            (item) => item.group_id === deletionTarget.groupId,
          );
          const row = section?.rows.find(
            (item) => item.key === deletionTarget.rowKey,
          );
          return section && row ? { section, row } : undefined;
        })()
      : undefined;
  const deletingAttributeName = deletingAttribute
    ? (attributes.find(
        (attribute) => attribute.id === deletingAttribute.row.attribute_id,
      )?.name.pt ?? "esta especificação")
    : "esta especificação";

  function confirmDeletion() {
    if (deletionTarget?.kind === "group") {
      replaceSection(deletionTarget.groupId, null);
    }

    if (deletionTarget?.kind === "attribute" && deletingAttribute) {
      replaceRows(deletingAttribute.section, deletingAttribute.row.key, null);
    }

    setDeletionTarget(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <SortableList
        items={sections}
        getId={(s) => s.group_id || "__ungrouped__"}
        onReorder={commit}
        className="space-y-3"
        renderItem={(section, sectionHandle) => {
          // Template attributes of this group, or anything when there is no
          // template; an attribute appears once in the whole table.
          const selectable = attributes.filter((a) =>
            templateLayout
              ? templateLayout.get(a.id) === section.group_id
              : true,
          );
          const movableGroups = attributeGroups.filter((g) =>
            allowedGroupIds.has(g.id),
          );
          const isUngrouped = !section.group_id;

          return (
            <div
              className={cn(
                "rounded-md border bg-muted/30",
                isUngrouped ? "border-amber-400" : "border-border",
              )}
              data-editor-group-id={section.group_id || undefined}
            >
              <div className="flex items-center gap-2 px-3 py-2">
                <div className="flex shrink-0 items-center">
                  {sectionHandle}
                </div>
                {isUngrouped ? (
                  <span className="flex flex-1 items-center gap-1.5 text-sm font-semibold text-amber-700">
                    <AlertTriangle className="size-4" />
                    Sem grupo — mova cada atributo para um grupo
                  </span>
                ) : (
                  <span className="flex-1 text-sm font-semibold text-foreground uppercase">
                    {groupName(section.group_id)}
                  </span>
                )}
                <button
                  type="button"
                  aria-label="Remover grupo e seus atributos"
                  onClick={() =>
                    setDeletionTarget({
                      kind: "group",
                      groupId: section.group_id,
                    })
                  }
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>

              <div className="flex flex-col gap-2 px-2 pb-2">
                <SortableList
                  items={section.rows}
                  getId={(r) => r.key || r.specs[0]!.id}
                  onReorder={(rows) =>
                    replaceSection(section.group_id, { ...section, rows })
                  }
                  renderItem={(row, handle) => (
                    <AttributeCard
                      row={row}
                      handle={handle}
                      attributes={attributes}
                      selectable={selectable.filter(
                        (a) =>
                          a.id === row.attribute_id ||
                          !usedAttributeIds.has(a.id),
                      )}
                      movableGroups={movableGroups}
                      canChangeGroup={!templateLayout || isUngrouped}
                      highlightCount={highlightCount}
                      maxHighlights={maxHighlights}
                      locale={locale}
                      compact={compact}
                      variationIndex={variationIndex}
                      focusAttributeId={focusAttributeId}
                      payloadIndex={allRows
                        .flatMap((item) => item.specs)
                        .filter((item) => item.attribute_id)
                        .findIndex((item) => item.id === row.specs[0]?.id)}
                      errors={errors}
                      onClearError={onClearError}
                      onChange={(next) => replaceRows(section, row.key, next)}
                      onMove={(toGroupId) => moveRows(section, row, toGroupId)}
                      onRequestDelete={() =>
                        setDeletionTarget({
                          kind: "attribute",
                          groupId: section.group_id,
                          rowKey: row.key,
                        })
                      }
                    />
                  )}
                  append={
                    !isUngrouped && (
                      <button
                        type="button"
                        onClick={() =>
                          replaceSection(section.group_id, {
                            ...section,
                            rows: [
                              ...section.rows,
                              {
                                key: "",
                                attribute_id: "",
                                specs: [newSpec(0, section.group_id)],
                              },
                            ],
                          })
                        }
                        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
                      >
                        <Plus className="size-3.5" />
                        Adicionar atributo em {groupName(section.group_id)}
                      </button>
                    )
                  }
                />
              </div>
            </div>
          );
        }}
      />

      {addableGroups.length > 0 ? (
        <div className="rounded-md border border-dashed border-border bg-muted/20 p-3">
          <div className="mb-2">
            <p className="text-sm font-medium text-foreground">
              Adicionar grupo de especificações
            </p>
            <p className="text-xs text-muted-foreground">
              Organize os atributos em seções que aparecem juntas no produto.
            </p>
          </div>
          <Select
            value=""
            onValueChange={(value) => {
              if (value) addSection(value);
            }}
          >
            <SelectTrigger
              className="w-full bg-card"
              aria-label="Adicionar grupo de especificações"
            >
              <SelectValue placeholder="Selecione um grupo para adicionar" />
            </SelectTrigger>
            <SelectContent>
              {addableGroups.map((group) => (
                <SelectItem key={group.id} value={group.id}>
                  {group.name.pt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : (
        attributeGroups.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Nenhum grupo de atributos cadastrado. Cadastre os grupos em Catálogo
            › Grupos de atributos.
          </p>
        )
      )}
      <AdminConfirmDialog
        open={deletionTarget !== null}
        title={
          deletionTarget?.kind === "group"
            ? "Excluir grupo de especificações?"
            : "Excluir especificação?"
        }
        description={
          deletionTarget?.kind === "group"
            ? `O grupo “${groupName(deletingGroup?.group_id ?? "")}” e todos os seus atributos e entradas serão removidos.`
            : `A especificação “${deletingAttributeName}” e todas as suas entradas serão removidas.`
        }
        confirmLabel="Excluir"
        destructive
        onConfirm={confirmDeletion}
        onCancel={() => setDeletionTarget(null)}
      />
    </div>
  );
}

interface AttributeCardProps {
  row: AttributeRows;
  handle: React.ReactNode;
  attributes: Attribute[];
  /** Attributes this row may switch to. */
  selectable: Attribute[];
  /** Groups available as destinations, including the attribute's current group. */
  movableGroups: AttributeGroup[];
  /** False when a template fixes the group of every attribute. */
  canChangeGroup: boolean;
  highlightCount: number;
  maxHighlights: number;
  locale: SpecLocale;
  compact: boolean;
  onChange: (next: AttributeRows | null) => void;
  onMove: (toGroupId: string) => void;
  variationIndex: number;
  focusAttributeId?: string;
  payloadIndex: number;
  errors: Record<string, string>;
  onClearError?: (path?: string) => void;
  onRequestDelete: () => void;
}

function AttributeCard({
  row,
  handle,
  attributes,
  selectable,
  movableGroups,
  canChangeGroup,
  highlightCount,
  maxHighlights,
  locale,
  compact,
  onChange,
  onMove,
  variationIndex,
  focusAttributeId,
  payloadIndex,
  errors,
  onClearError,
  onRequestDelete,
}: AttributeCardProps) {
  const isHighlighted = row.specs.some((s) => s.highlighted);
  const attribute = attributes.find((a) => a.id === row.attribute_id);
  // Several entries form one cell shown side by side; the highlight strip
  // holds a single figure, so only a one-entry attribute can be highlighted.
  const hasManyEntries = row.specs.length > 1;
  const highlightDisabledReason = !row.attribute_id
    ? "Selecione um atributo para marcar como destaque."
    : hasManyEntries
      ? "Atributos com várias entradas não podem ser destacados."
      : !isHighlighted && highlightCount >= maxHighlights
        ? `Você pode destacar no máximo ${maxHighlights} atributos.`
        : null;

  function setAttribute(next: Attribute | null) {
    onClearError?.(attributePath);
    onChange({
      key: next?.id ?? row.specs[0]!.id,
      attribute_id: next?.id ?? "",
      specs: row.specs.map((s) => ({
        ...s,
        attribute_id: next?.id ?? "",
        attribute_name: next?.name,
        highlighted: s.highlighted,
      })),
    });
  }

  /** Writes `text` into the edited locale of an I18nString field. */
  function withLocale(current: I18nString | undefined, text: string) {
    const next: I18nString = { ...current, pt: current?.pt ?? "" };
    if (locale === "pt") next.pt = text;
    else next[locale] = text || undefined;
    return next;
  }

  function setLineField(
    specId: string,
    field: "value" | "description",
    text: string,
  ) {
    onChange({
      ...row,
      specs: row.specs.map((s) =>
        s.id === specId ? { ...s, [field]: withLocale(s[field], text) } : s,
      ),
    });
  }

  function addLine() {
    const first = row.specs[0]!;
    onChange({
      ...row,
      specs: [
        ...row.specs,
        {
          ...newSpec(0, first.group_id),
          attribute_id: row.attribute_id,
          attribute_name: first.attribute_name,
        },
      ],
    });
  }

  function removeLine(specId: string) {
    onClearError?.(`variants.${variationIndex}.attributes`);
    const remaining = row.specs.filter((s) => s.id !== specId);
    onChange(remaining.length ? { ...row, specs: remaining } : null);
  }

  function fieldPath(spec: WizardSpec, field: "value" | "description") {
    const lineOffset = row.specs
      .filter((item) => item.attribute_id)
      .findIndex((item) => item.id === spec.id);
    const safeIndex =
      payloadIndex < 0 ? 0 : payloadIndex + Math.max(lineOffset, 0);
    return `variants.${variationIndex}.attributes.${safeIndex}.${field}.${locale}`;
  }

  const attributeIndex = payloadIndex;
  const attributePath = `variants.${variationIndex}.attributes.${Math.max(attributeIndex, 0)}.attribute_id`;
  const groupPath = `variants.${variationIndex}.attributes.${Math.max(attributeIndex, 0)}.group_id`;

  return (
    <div
      className={cn(
        "rounded-md border border-border bg-card",
        focusAttributeId === row.attribute_id &&
          "ring-2 ring-primary/40 ring-offset-1",
      )}
      data-editor-spec-id={row.attribute_id || undefined}
    >
      <div
        className={cn(
          "flex items-center gap-2 border-b border-border px-3",
          compact ? "py-2" : "py-2.5",
        )}
      >
        <div className="flex shrink-0 items-center [&_button]:cursor-grab [&_button]:active:cursor-grabbing">
          {handle}
        </div>

        <div className="min-w-0 flex-1">
          <Combobox
            items={selectable}
            value={attribute ?? null}
            itemToStringLabel={(a: Attribute) => a.name.pt}
            onValueChange={(attr: Attribute | null) => setAttribute(attr)}
          >
            <ComboboxTrigger
              render={
                <Button
                  variant="outline"
                  className="w-full justify-between overflow-hidden font-normal"
                  data-field-path={attributePath}
                  aria-invalid={Boolean(errors[attributePath])}
                >
                  <ComboboxValue>
                    {(value: Attribute | null) =>
                      value?.name.pt ? (
                        <span className="block truncate">{value.name.pt}</span>
                      ) : (
                        <span className="text-muted-foreground">
                          Selecione o atributo...
                        </span>
                      )
                    }
                  </ComboboxValue>
                </Button>
              }
            />
            <ComboboxContent>
              <ComboboxInput
                showTrigger={false}
                placeholder="Buscar atributo"
              />
              <ComboboxEmpty>Nenhum atributo disponível.</ComboboxEmpty>
              <ComboboxList>
                {(a: Attribute) => (
                  <ComboboxItem key={a.id} value={a}>
                    {a.name.pt}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          <AdminFieldError message={errors[attributePath]} />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canChangeGroup && movableGroups.length > 1 && row.attribute_id && (
            <div className="flex min-w-0 flex-col items-end">
              <Select
                value={row.specs[0]?.group_id ?? ""}
                onValueChange={(to) => {
                  if (to && to !== row.specs[0]?.group_id) {
                    onClearError?.(groupPath);
                    onMove(to);
                  }
                }}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 w-fit max-w-56 min-w-40 shrink-0 justify-between gap-1.5 px-2 text-xs font-medium"
                  aria-label="Mover atributo para outro grupo"
                  data-field-path={groupPath}
                  aria-invalid={Boolean(errors[groupPath])}
                >
                  <ArrowRightLeft className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="shrink-0 text-muted-foreground">Mover:</span>
                  <SelectValue placeholder="Mover para grupo" />
                </SelectTrigger>
                <SelectContent>
                  {movableGroups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name.pt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <AdminFieldError
                id={`${groupPath}-error`}
                message={errors[groupPath]}
              />
            </div>
          )}
          {!canChangeGroup && errors[groupPath] && (
            <div className="max-w-64">
              <AdminFieldError
                id={`${groupPath}-error`}
                message={errors[groupPath]}
              />
            </div>
          )}
          <span className="text-2xs text-muted-foreground uppercase">
            Destaque
          </span>
          {highlightDisabledReason ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <ToggleSwitch
                    checked={isHighlighted}
                    onChange={() => {}}
                    ariaDisabled
                    aria-label="Marcar como destaque"
                  />
                }
              />
              <TooltipContent>{highlightDisabledReason}</TooltipContent>
            </Tooltip>
          ) : (
            <ToggleSwitch
              checked={isHighlighted}
              onChange={(checked) =>
                onChange({
                  ...row,
                  specs: row.specs.map((s) => ({ ...s, highlighted: checked })),
                })
              }
              aria-label="Marcar como destaque"
            />
          )}
          <button
            type="button"
            aria-label="Remover especificação"
            onClick={onRequestDelete}
            className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        {row.specs.map((spec, i) => (
          <div key={spec.id} className="flex items-start gap-2">
            <div
              className={cn(
                "grid min-w-0 flex-1 gap-2",
                compact
                  ? "grid-cols-1"
                  : "grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
              )}
            >
              {/* The value may span lines (e.g. "Freq: …" / "Boost: …"); the
                  site keeps the breaks. */}
              <div className="min-w-0">
                <Textarea
                  rows={1}
                  value={spec.value[locale] ?? ""}
                  name={fieldPath(spec, "value")}
                  data-editor-focus="true"
                  data-field-path={fieldPath(spec, "value")}
                  aria-invalid={Boolean(errors[fieldPath(spec, "value")])}
                  aria-describedby={
                    errors[fieldPath(spec, "value")]
                      ? `${fieldPath(spec, "value")}-error`
                      : undefined
                  }
                  required={locale === "pt"}
                  onChange={(e) => {
                    onClearError?.(fieldPath(spec, "value"));
                    setLineField(spec.id, "value", e.target.value);
                  }}
                  placeholder="Valor — ex: 1 x 3500W"
                  className="min-h-9 resize-y"
                />
                <AdminFieldError
                  id={`${fieldPath(spec, "value")}-error`}
                  message={errors[fieldPath(spec, "value")]}
                />
              </div>
              <div className="min-w-0">
                <Input
                  value={spec.description?.[locale] ?? ""}
                  name={fieldPath(spec, "description")}
                  data-field-path={fieldPath(spec, "description")}
                  aria-invalid={Boolean(errors[fieldPath(spec, "description")])}
                  aria-describedby={
                    errors[fieldPath(spec, "description")]
                      ? `${fieldPath(spec, "description")}-error`
                      : undefined
                  }
                  onChange={(e) => {
                    onClearError?.(fieldPath(spec, "description"));
                    setLineField(spec.id, "description", e.target.value);
                  }}
                  placeholder="Rótulo (opcional) — ex: @1 Ohm"
                />
                <AdminFieldError
                  id={`${fieldPath(spec, "description")}-error`}
                  message={errors[fieldPath(spec, "description")]}
                />
              </div>
            </div>
            <button
              type="button"
              aria-label={`Remover linha ${i + 1}`}
              onClick={() => removeLine(spec.id)}
              className={cn(
                "mt-2 shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
                row.specs.length === 1 && "invisible",
              )}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}

        {isHighlighted ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-disabled="true"
                  className="flex w-fit cursor-not-allowed items-center gap-1 text-xs font-medium text-muted-foreground opacity-50 aria-disabled:cursor-not-allowed"
                >
                  <Plus className="size-3.5" />
                  Adicionar entrada
                </button>
              }
            />
            <TooltipContent>
              Remova o destaque para adicionar mais entradas.
            </TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={addLine}
            className="flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <Plus className="size-3.5" />
            Adicionar entrada
          </button>
        )}
      </div>
    </div>
  );
}
