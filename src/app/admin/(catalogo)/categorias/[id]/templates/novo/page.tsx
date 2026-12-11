import { adminHref } from "@/lib/admin-url";
import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminCategoriaTemplateNovoPage({
  params,
}: PageProps) {
  const { id } = await params;
  redirect(adminHref(`/admin/templates/novo?categoryId=${id}`));
}
