"use client";

import { useGetApiLegalPages } from "@/api/stetsom";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminEditorFooterSkeleton,
  AdminFormSkeleton,
} from "@/app/admin/_components/crud/admin-skeletons";
import { LegalPageForm } from "./legal-page-form";

export function LegalPageEditor({ id }: { id?: string }) {
  const { data, isError, isPending } = useGetApiLegalPages();
  const item = data?.find((page) => page.id === id);

  if (data && (!id || item)) {
    return <LegalPageForm key={id ?? "novo"} item={item} pages={data} />;
  }

  if (isPending) {
    return (
      <AdminPageLayout footer={<AdminEditorFooterSkeleton />}>
        <AdminFormSkeleton sections={2} />
      </AdminPageLayout>
    );
  }

  const message = isError
    ? "Não foi possível carregar páginas legais."
    : data
      ? "Item do rodapé não encontrado."
      : "Não foi possível carregar páginas legais.";

  return (
    <AdminPageLayout>
      <p role="alert" className="text-sm text-muted-foreground">
        {message}
      </p>
    </AdminPageLayout>
  );
}
