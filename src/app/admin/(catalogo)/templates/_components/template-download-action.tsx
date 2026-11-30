"use client";

import type { Template } from "@/api/stetsom";
import { AdminRowAction } from "@/app/admin/_components/crud/admin-row-actions";
import {
  downloadTemplateSpecSheet,
  specSheetFilename,
} from "@/app/admin/_components/spec-sheets/download-spec-sheet";
import { useAdminToast } from "@/hooks/use-admin-toast";
import { useState } from "react";

interface TemplateDownloadActionProps {
  template: Template;
}

/**
 * Downloads the fill-in spec workbook (.xlsx) of a template straight from the
 * list, without opening the editor. Shows a pending label while the file is
 * generated and a toast if the request fails.
 */
export function TemplateDownloadAction({
  template,
}: Readonly<TemplateDownloadActionProps>) {
  const toast = useAdminToast();
  const [isDownloading, setIsDownloading] = useState(false);

  async function handleDownload() {
    setIsDownloading(true);
    try {
      await downloadTemplateSpecSheet(template.id, {
        filename: specSheetFilename(template.name.pt),
      });
    } catch (error) {
      toast.apiError(error, "Não foi possível gerar a planilha");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <AdminRowAction onClick={handleDownload} disabled={isDownloading}>
      {isDownloading ? "Gerando…" : "Baixar planilha"}
    </AdminRowAction>
  );
}
