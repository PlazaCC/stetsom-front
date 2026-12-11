import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  importSheet: vi.fn(),
  download: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  postApiSpecSheetsImport: mocks.importSheet,
}));
vi.mock("@/app/admin/_components/spec-sheets/download-spec-sheet", () => ({
  downloadTemplateSpecSheet: mocks.download,
  specSheetFilename: (name: string) => `${name}.xlsx`,
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({
    apiError: mocks.toastError,
    success: mocks.toastSuccess,
  }),
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string }) => (
    <button {...props}>{children}</button>
  ),
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    children,
  }: React.PropsWithChildren<{ onOpenChange: (open: boolean) => void }>) => (
    <div>{children}</div>
  ),
  DialogContent: ({ children }: React.PropsWithChildren) => (
    <section role="dialog">{children}</section>
  ),
  DialogBody: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  DialogFooter: ({ children }: React.PropsWithChildren) => (
    <footer>{children}</footer>
  ),
  DialogHeader: ({ children }: React.PropsWithChildren) => (
    <header>{children}</header>
  ),
  DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
}));

import { SpecImportDialog } from "./spec-import-dialog";
import type { WizardVariation } from "./wizard-store";

const current: WizardVariation[] = [
  {
    id: "old",
    label: "Áudio Padrão",
    order: 0,
    specs: [
      {
        id: "old-spec",
        attribute_id: "power",
        attribute_name: { pt: "Potência" },
        group_id: "audio",
        value: { pt: "100 W" },
        order: 0,
        highlighted: true,
      },
    ],
  },
];
const preview = (patch: Record<string, unknown> = {}) => ({
  sheets: [
    {
      name: "Audio Padrao",
      status: "ready",
      lines: 2,
      variant_name: "Áudio Padrão",
    },
    { name: "Notas", status: "ignored", lines: 0, reason: "Aba ignorada" },
    {
      name: "Broken",
      status: "invalid",
      lines: 0,
      reason: "Colunas inválidas",
    },
  ],
  variants: [
    {
      name: "Audio Padrao",
      attributes: [
        {
          attribute_id: "power",
          attribute_name: "Potência",
          group_id: "audio",
          value: { pt: "120 W" },
        },
        {
          attribute_id: "voltage",
          attribute_name: "Tensão",
          group_id: "electrical",
          value: { pt: "12 V" },
          description: { pt: "Nominal" },
        },
        {
          attribute_id: "voltage",
          attribute_name: "Tensão",
          group_id: "electrical",
          value: { pt: "14 V" },
        },
      ],
    },
  ],
  errors: [],
  warnings: ["Uma observação"],
  ...patch,
});

describe("SpecImportDialog", () => {
  beforeEach(() => {
    mocks.importSheet.mockReset().mockResolvedValue(preview());
    mocks.download.mockReset().mockResolvedValue(undefined);
    mocks.toastError.mockReset();
    mocks.toastSuccess.mockReset();
  });

  it("previews workbook statuses and applies mapped variations while retaining IDs and valid highlights", async () => {
    const onApply = vi.fn();
    const onClose = vi.fn();
    const { container } = render(
      <SpecImportDialog
        templateId="template-1"
        templateName="Som"
        productName="Amplificador"
        variations={current}
        onApply={onApply}
        onClose={onClose}
      />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["sheet"], "specs.xlsx")] },
    });
    await screen.findByText("Aplicar 1 variação(ões)");
    expect(mocks.importSheet).toHaveBeenCalledWith({
      file: expect.any(File),
      template_id: "template-1",
    });
    expect(screen.getByText("Pronta")).toBeInTheDocument();
    expect(screen.getByText("Ignorada")).toBeInTheDocument();
    expect(screen.getByText("Com erros")).toBeInTheDocument();
    expect(screen.getByText("Uma observação")).toBeInTheDocument();
    expect(
      screen.getByText(/Nada é salvo até você salvar o produto/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Aplicar 1 variação(ões)" }),
    );
    const applied = onApply.mock.calls[0]?.[0] as WizardVariation[];
    expect(applied[0]?.id).toBe("old");
    expect(applied[0]?.specs[0]).toMatchObject({
      attribute_id: "power",
      highlighted: true,
    });
    expect(applied[0]?.specs.slice(1).every((spec) => !spec.highlighted)).toBe(
      true,
    );
    expect(applied[0]?.specs[1]?.description).toEqual({ pt: "Nominal" });
    expect(mocks.toastSuccess).toHaveBeenCalledWith(
      "Planilha aplicada",
      expect.any(String),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("disables apply for workbook errors and reports import and download failures", async () => {
    mocks.importSheet.mockResolvedValueOnce(
      preview({ errors: ["Linha inválida"], warnings: [] }),
    );
    const onApply = vi.fn();
    const { container, rerender } = render(
      <SpecImportDialog
        templateId="template-1"
        productName="Produto"
        variations={[]}
        onApply={onApply}
        onClose={vi.fn()}
      />,
    );
    fireEvent.change(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      { target: { files: [new File(["bad"], "bad.xlsx")] } },
    );
    const apply = await screen.findByRole("button", {
      name: "Aplicar 1 variação(ões)",
    });
    expect(apply).toBeDisabled();
    expect(screen.getByText("Linha inválida")).toBeInTheDocument();

    mocks.importSheet.mockRejectedValueOnce(new Error("bad workbook"));
    fireEvent.change(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      { target: { files: [new File(["bad"], "broken.xlsx")] } },
    );
    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível ler a planilha",
      ),
    );

    mocks.download.mockRejectedValueOnce(new Error("download failed"));
    fireEvent.click(
      screen.getByRole("button", { name: "Baixar planilha do template" }),
    );
    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível gerar a planilha",
      ),
    );
    expect(mocks.download).toHaveBeenCalledWith("template-1", {
      variantNames: [],
      filename: "Produto.xlsx",
    });
    rerender(
      <SpecImportDialog
        templateId=""
        productName=""
        variations={[]}
        onApply={onApply}
        onClose={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Baixar planilha do template" }),
    ).not.toBeInTheDocument();
  });

  it("uses the template or product fallback name for downloads and closes explicitly", async () => {
    mocks.download.mockResolvedValueOnce(undefined);
    const onClose = vi.fn();
    render(
      <SpecImportDialog
        templateId="template-2"
        templateName="Modelo A"
        productName=""
        variations={current}
        onApply={vi.fn()}
        onClose={onClose}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Baixar planilha do template" }),
    );
    await waitFor(() =>
      expect(mocks.download).toHaveBeenCalledWith("template-2", {
        variantNames: ["Áudio Padrão"],
        filename: "Modelo A.xlsx",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalled();
  });
});
