import { TemplateForm } from "@/app/admin/(catalogo)/categorias/_components/template-form";

interface PageProps {
  params: Promise<{ templateId: string }>;
}

export default async function EditTemplatePage({ params }: PageProps) {
  const { templateId } = await params;
  return <TemplateForm mode="edit" categoryId="" templateId={templateId} />;
}
