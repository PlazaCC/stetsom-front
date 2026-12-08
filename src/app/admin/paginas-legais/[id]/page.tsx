import { LegalPageEditor } from "../_components/legal-page-editor";

export default async function EditLegalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LegalPageEditor id={id} />;
}
