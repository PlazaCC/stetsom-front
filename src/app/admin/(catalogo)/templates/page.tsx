"use client";

import {
  AdminDataTable,
  type AdminTableColumn,
} from "@/app/admin/_components/crud/admin-data-table";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  LocalizedNameCell,
  LocaleFlagsCell,
  populatedLocales,
} from "@/app/admin/_components/crud/localized-table-cells";
import {
  AdminRowAction,
  AdminRowActions,
} from "@/app/admin/_components/crud/admin-row-actions";
import { useGetApiCategoriesAdmin, useGetApiTemplates } from "@/api/stetsom";
import type { Template } from "@/api/stetsom";
import { LayoutTemplate } from "lucide-react";
import { TemplateCreateAction } from "./_components/template-create-action";
import { TemplateDownloadAction } from "./_components/template-download-action";
import { TemplateDuplicateAction } from "./_components/template-duplicate-action";

export default function AdminTemplatesPage() {
  const { data: templates = [], isLoading } = useGetApiTemplates();
  const { data: categories = [] } = useGetApiCategoriesAdmin();

  function categoryName(t: Template): string {
    return categories.find((c) => c.id === t.category_id)?.name.pt ?? "—";
  }

  const columns: AdminTableColumn<Template>[] = [
    {
      key: "name",
      header: "Nome",
      render: (t) => <LocalizedNameCell value={t.name} />,
    },
    {
      key: "locales",
      header: "Idiomas",
      render: (t) => <LocaleFlagsCell locales={populatedLocales(t.name)} />,
    },
    {
      key: "attributes",
      header: "Atributos",
      render: (t) => (
        <span className="text-muted-foreground">
          {t.groups.reduce((n, g) => n + g.attributes.length, 0)} em{" "}
          {t.groups.length} grupo(s)
        </span>
      ),
    },
    {
      key: "category",
      header: "Categoria",
      render: (t) => (
        <span className="text-muted-foreground">{categoryName(t)}</span>
      ),
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      render: (t) => (
        <AdminRowActions>
          <TemplateDownloadAction template={t} />
          <TemplateDuplicateAction template={t} />
          <AdminRowAction
            href={`/admin/categorias/${t.category_id}/templates/${t.id}`}
          >
            Editar
          </AdminRowAction>
        </AdminRowActions>
      ),
    },
  ];

  return (
    <AdminPageLayout>
      <AdminDataTable
        columns={columns}
        data={templates}
        isLoading={isLoading}
        keyExtractor={(t) => t.id}
        emptyTitle="Nenhum template cadastrado"
        emptyDescription="Crie um template para padronizar os dados técnicos de uma categoria."
        emptyIcon={LayoutTemplate}
        emptyAction={<TemplateCreateAction categories={categories} />}
        action={<TemplateCreateAction categories={categories} />}
      />
    </AdminPageLayout>
  );
}
