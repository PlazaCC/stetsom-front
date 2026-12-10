import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string; templateId: string }>;
}

export default async function AdminCategoriaTemplateEditPage({
  params,
}: PageProps) {
  const { templateId } = await params;
  redirect(`/admin/templates/${templateId}`);
}
