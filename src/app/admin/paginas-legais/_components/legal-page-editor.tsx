"use client";

import { useGetApiLegalPages } from "@/api/stetsom";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import { LegalPageForm } from "./legal-page-form";

export function LegalPageEditor({ id }: { id?: string }) {
  const { data, isError } = useGetApiLegalPages();
  const item = data?.find((page) => page.id === id);

  if (data && (!id || item)) {
    return <LegalPageForm key={id ?? "novo"} item={item} pages={data} />;
  }

  const message = isError
    ? "Não foi possível carregar páginas legais."
    : data
      ? "Item do rodapé não encontrado."
      : "Carregando páginas legais…";

  return (
    <AdminPageLayout>
      <p
        role={isError || data ? "alert" : "status"}
        className="text-sm text-muted-foreground"
      >
        {message}
      </p>
    </AdminPageLayout>
  );
}
