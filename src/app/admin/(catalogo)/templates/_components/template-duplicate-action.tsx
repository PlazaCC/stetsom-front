"use client";

import { getGetApiTemplatesQueryKey, postApiTemplates } from "@/api/stetsom";
import type { I18nString, Template, TemplateGroupInput } from "@/api/stetsom";
import { AdminRowAction } from "@/app/admin/_components/crud/admin-row-actions";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface TemplateDuplicateActionProps {
  template: Template;
}

/** Suffix added to each locale of a duplicated template's name. */
const COPY_SUFFIX = " (cópia)";

/** Appends the copy suffix to every locale present on the source name. */
function buildCopyName(name: I18nString): I18nString {
  const copy: I18nString = { pt: `${name.pt}${COPY_SUFFIX}` };
  if (name.en !== undefined) copy.en = `${name.en}${COPY_SUFFIX}`;
  if (name.es !== undefined) copy.es = `${name.es}${COPY_SUFFIX}`;
  return copy;
}

/**
 * Rebuilds the source template's groups as a create payload, preserving group
 * order and the attributes (and their order) inside each group, re-indexing
 * both so the copy is normalized.
 */
function buildGroupsPayload(template: Template): TemplateGroupInput[] {
  return template.groups
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((group, groupOrder) => ({
      group_id: group.group_id,
      order: groupOrder,
      attributes: group.attributes
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((attr, attrOrder) => ({
          attribute_id: attr.attribute_id,
          order: attrOrder,
        })),
    }));
}

/**
 * Creates an independent copy of a template — same category, name (suffixed)
 * and groups/attributes (preserving order). The API has no duplication
 * endpoint, so the copy is built client-side from the source and POSTed as a
 * new template; it gets its own id, so edits to either side never affect the
 * other.
 */
export function TemplateDuplicateAction({
  template,
}: Readonly<TemplateDuplicateActionProps>) {
  const queryClient = useQueryClient();
  const toast = useAdminToast();

  const duplicateMutation = useMutation({
    mutationFn: () => {
      const groups = buildGroupsPayload(template);
      return postApiTemplates({
        name: buildCopyName(template.name),
        category_id: template.category_id,
        groups: groups.length > 0 ? groups : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: getGetApiTemplatesQueryKey(),
      });
      toast.success(
        "Template duplicado",
        "A cópia é independente — edite o nome ou os atributos sem afetar o original.",
      );
    },
    onError: (e) => toast.apiError(e, "Não foi possível duplicar o template"),
  });

  return (
    <AdminRowAction
      onClick={() => duplicateMutation.mutate()}
      disabled={duplicateMutation.isPending}
    >
      {duplicateMutation.isPending ? "Duplicando…" : "Duplicar"}
    </AdminRowAction>
  );
}
