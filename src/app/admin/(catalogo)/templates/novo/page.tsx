import { TemplateForm } from "@/app/admin/(catalogo)/categorias/_components/template-form";

interface PageProps {
  searchParams: Promise<{ categoryId?: string }>;
}

export default async function NewTemplatePage({ searchParams }: PageProps) {
  const { categoryId } = await searchParams;
  return <TemplateForm mode="create" categoryId={categoryId ?? ""} />;
}
