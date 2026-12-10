import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminCategoriaTemplateNovoPage({
  params,
}: PageProps) {
  const { id } = await params;
  redirect(`/admin/templates/novo?categoryId=${id}`);
}
