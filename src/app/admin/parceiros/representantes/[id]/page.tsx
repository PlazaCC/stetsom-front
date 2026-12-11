import { ParceirosContent } from "../../_components/parceiros-content";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditRepresentativePage({ params }: PageProps) {
  const { id } = await params;
  return <ParceirosContent activeType="REPRESENTATIVE" editorMode={id} />;
}
