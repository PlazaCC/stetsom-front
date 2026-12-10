import { ParceirosContent } from "../../_components/parceiros-content";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditServiceCenterPage({ params }: PageProps) {
  const { id } = await params;
  return <ParceirosContent activeType="SERVICE_CENTER" editorMode={id} />;
}
