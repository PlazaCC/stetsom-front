import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { PostApiPartnerLocationsImportWorkbook200 } from "@/api/stetsom/model/postApiPartnerLocationsImportWorkbook200";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ImportPartnersDialog } from "./import-partners-dialog";

const mocks = vi.hoisted(() => ({
  csv: vi.fn(),
  workbook: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
const xlsx = vi.hoisted(() => ({
  book: vi.fn(),
  sheet: vi.fn((rows: unknown[][]) => rows),
  append: vi.fn(),
  write: vi.fn(),
}));
vi.mock("@/api/stetsom", () => ({
  postApiPartnerLocationsImport: mocks.csv,
  postApiPartnerLocationsImportWorkbook: mocks.workbook,
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ success: mocks.success, error: mocks.error }),
}));
vi.mock("@e965/xlsx", () => ({
  utils: {
    book_new: xlsx.book,
    aoa_to_sheet: xlsx.sheet,
    book_append_sheet: xlsx.append,
  },
  writeFile: xlsx.write,
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogContent: ({ children }: { children: React.ReactNode }) => (
    <section role="dialog">{children}</section>
  ),
  DialogBody: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogFooter: ({ children }: { children: React.ReactNode }) => (
    <footer>{children}</footer>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <header>{children}</header>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
}));

const csvReport = {
  total: 2,
  valid: 1,
  created: 1,
  warnings: [
    {
      line: 2,
      field: "phone",
      reason: "telefone incompleto",
      orientation: "Confira o DDD.",
    },
  ],
  errors: [{ line: 3, field: "name", reason: "nome obrigatório" }],
  skipped: [{ line: 4, name: "Duplicado" }],
  withoutCoordinates: [{ line: 2, name: "Oficina" }],
};
const workbookResult = {
  sheets: [
    {
      name: "Representantes",
      status: "ready",
      rows: [{ line: 2, values: {} }],
    },
    {
      name: "Leia-me",
      status: "ignored",
      rows: [],
      reason: "Aba informativa.",
    },
    {
      name: "Dados antigos",
      status: "unsupported",
      rows: [],
      reason: "Cabeçalho não reconhecido.",
    },
  ],
  report: {
    ...csvReport,
    errors: [],
    warnings: [],
    skipped: [],
    withoutCoordinates: [],
  },
} as unknown as PostApiPartnerLocationsImportWorkbook200;

function renderDialog(onImported = vi.fn(), onClose = vi.fn()) {
  return {
    ...render(
      <ImportPartnersDialog
        type="REPRESENTATIVE"
        noun="representante"
        onImported={onImported}
        onClose={onClose}
      />,
    ),
    onImported,
    onClose,
  };
}

function selectFile(file: File) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  fireEvent.change(input, { target: { files: [file] } });
}

beforeEach(() => {
  for (const mock of [mocks.csv, mocks.workbook, mocks.success, mocks.error])
    mock.mockReset();
  for (const mock of [xlsx.book, xlsx.append, xlsx.write]) mock.mockReset();
  xlsx.sheet.mockClear();
  mocks.csv.mockResolvedValue(csvReport);
  mocks.workbook.mockResolvedValue(workbookResult);
  xlsx.book.mockReturnValue({});
});

describe("ImportPartnersDialog", () => {
  it("previews a CSV, explains warnings and errors, then confirms only after validation", async () => {
    const { onImported, onClose } = renderDialog();
    const csv = new File(
      ["Nome Fantasia,Cidade\nOficina,São Paulo"],
      "rede.csv",
      { type: "text/csv" },
    );
    Object.defineProperty(csv, "text", {
      value: async () => "Nome Fantasia,Cidade\nOficina,São Paulo",
    });
    selectFile(csv);

    expect(
      await screen.findByText("2", { selector: "strong" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Duplicado/)).toBeInTheDocument();
    expect(screen.getByText(/telefone incompleto/)).toBeInTheDocument();
    expect(screen.getByText(/nome obrigatório/)).toBeInTheDocument();
    expect(mocks.csv).toHaveBeenCalledWith(
      expect.objectContaining({
        csv: expect.stringContaining("Oficina"),
        dry_run: true,
        type: "REPRESENTATIVE",
      }),
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Importar 1 registro(s)" }),
    );
    await waitFor(() =>
      expect(mocks.csv).toHaveBeenLastCalledWith(
        expect.objectContaining({ dry_run: false }),
      ),
    );
    expect(mocks.success).toHaveBeenCalledWith("1 registro importado");
    expect(onImported).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("previews workbook sheets and commits the explicitly selected sheet type", async () => {
    const { onClose } = renderDialog();
    selectFile(new File(["workbook"], "rede.xlsx"));
    expect(await screen.findByText("Abas encontradas")).toBeInTheDocument();
    expect(screen.getByText("Aba informativa.")).toBeInTheDocument();
    expect(screen.getByText("Cabeçalho não reconhecido.")).toBeInTheDocument();
    fireEvent.change(
      screen.getByRole("combobox", { name: "Tipo da aba Representantes" }),
      { target: { value: "SERVICE_CENTER" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Importar 1 registro(s)" }),
    );
    await waitFor(() =>
      expect(mocks.workbook).toHaveBeenLastCalledWith(
        expect.objectContaining({
          dry_run: "false",
          selections: JSON.stringify({ Representantes: "SERVICE_CENTER" }),
        }),
      ),
    );
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("keeps the selected CSV and offers a retry when the import API rejects it", async () => {
    mocks.csv.mockRejectedValueOnce({ response: { status: 413 } });
    renderDialog();
    const csv = new File(["large"], "large.csv", { type: "text/csv" });
    Object.defineProperty(csv, "text", { value: async () => "large" });
    selectFile(csv);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "excede o limite de 10 MB",
    );
    expect(mocks.error).toHaveBeenCalledWith(
      "Não foi possível processar a planilha",
      expect.stringContaining("10 MB"),
    );
    expect(
      screen.getByRole("button", { name: "large.csv" }),
    ).toBeInTheDocument();
  });

  it("shows a recoverable validation message when the workbook is rejected", async () => {
    mocks.workbook.mockRejectedValueOnce({ response: { status: 422 } });
    renderDialog();
    selectFile(new File(["workbook"], "rede.xlsx"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Baixe o modelo oficial",
    );
    expect(
      screen.getByRole("button", { name: "rede.xlsx" }),
    ).toBeInTheDocument();
    expect(mocks.error).toHaveBeenCalledWith(
      "Não foi possível processar o arquivo XLSX",
      expect.stringContaining("validar o arquivo"),
    );
  });

  it("lets the editor deselect sheets, download row corrections, and confirm a workbook", async () => {
    mocks.workbook.mockResolvedValueOnce({
      ...workbookResult,
      sheets: [
        {
          ...workbookResult.sheets[0],
          rows: [
            {
              line: 2,
              values: { name: "Oficina", city: "Santos" },
            },
          ],
        },
        ...workbookResult.sheets.slice(1),
      ],
      report: {
        ...workbookResult.report,
        errors: [
          {
            sheet: "Representantes",
            line: 2,
            field: "city",
            reason: "Cidade inválida",
            orientation: "Informe uma cidade válida.",
            original: { city: "???" },
          },
        ],
      },
    });
    const { onImported } = renderDialog();
    selectFile(new File(["workbook"], "rede.xlsx"));

    const sheet = await screen.findByRole("checkbox", {
      name: "Selecionar aba Representantes",
    });
    fireEvent.click(sheet);
    expect(
      screen.getByRole("button", { name: "Importar 1 registro(s)" }),
    ).toBeDisabled();
    fireEvent.click(sheet);

    fireEvent.click(
      screen.getByRole("button", { name: "Baixar planilha com erros" }),
    );
    await waitFor(() =>
      expect(xlsx.write).toHaveBeenCalledWith(
        expect.any(Object),
        "correcoes-rede-autorizada.xlsx",
      ),
    );
    expect(xlsx.append).toHaveBeenCalledTimes(2);

    fireEvent.click(
      screen.getByRole("button", { name: "Importar 1 registro(s)" }),
    );
    await waitFor(() => expect(onImported).toHaveBeenCalledOnce());
    expect(mocks.workbook).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dry_run: "false",
        selections: JSON.stringify({ Representantes: "REPRESENTATIVE" }),
      }),
    );
  });
});
