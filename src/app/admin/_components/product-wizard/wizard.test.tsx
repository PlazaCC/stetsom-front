import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EditorTarget } from "./editor-target";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  saveDraft: vi.fn(),
  publish: vi.fn(),
  delete: vi.fn(),
  preview: vi.fn(),
  firstPath: undefined as string | undefined,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
}));
vi.mock("./build-preview-model", () => ({ buildPreviewModel: () => ({}) }));
vi.mock("./use-wizard-mutations", () => ({
  useWizardMutations: () => ({
    categories: [],
    lines: [],
    templates: [],
    attributes: [],
    attributeGroups: [],
    isSaving: false,
    deleteMutation: { isPending: false, isSuccess: false },
    publishedResult: null,
    setPublishedResult: vi.fn(),
    handleSaveDraft: mocks.saveDraft,
    handlePublish: mocks.publish,
    handleDelete: mocks.delete,
    handlePreview: mocks.preview,
    formErrors: { firstPath: mocks.firstPath, errors: {}, clear: vi.fn() },
  }),
}));
vi.mock("./use-wizard-draft", () => ({
  useWizardDraft: () => ({
    draft: null,
    changedSince: false,
    restore: vi.fn(),
    discard: vi.fn(),
  }),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    children,
    footer,
  }: {
    children: React.ReactNode;
    footer: React.ReactNode;
  }) => (
    <main>
      {children}
      {footer}
    </main>
  ),
}));
vi.mock("@/app/admin/_components/crud/draft-restore-banner", () => ({
  DraftRestoreBanner: () => <div>Rascunho recuperável</div>,
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onBack,
    onPrimary,
    primaryLabel,
    secondaryAction,
    previewAction,
  }: {
    onBack: () => void;
    onPrimary: () => void;
    primaryLabel: string;
    secondaryAction?: { label: string; onClick: () => void };
    previewAction?: { label: string; onClick: () => void };
  }) => (
    <footer>
      <button type="button" onClick={onBack}>
        Voltar
      </button>
      {secondaryAction && (
        <button type="button" onClick={secondaryAction.onClick}>
          {secondaryAction.label}
        </button>
      )}
      {previewAction && (
        <button type="button" onClick={previewAction.onClick}>
          {previewAction.label}
        </button>
      )}
      <button type="button" onClick={onPrimary}>
        {primaryLabel}
      </button>
    </footer>
  ),
}));
vi.mock("@/app/admin/_components/product-wizard-step-success", () => ({
  ProductWizardStepSuccess: () => <div>Produto publicado</div>,
}));
vi.mock("./editor-panel", () => ({
  EditorPanel: ({
    selection,
    onSelectionChange,
  }: {
    selection: EditorTarget;
    onSelectionChange: (target: EditorTarget) => void;
  }) => (
    <div>
      <output data-testid="selection">{JSON.stringify(selection)}</output>
      <button
        type="button"
        onClick={() => onSelectionChange({ kind: "general", field: "title" })}
      >
        Editar título
      </button>
    </div>
  ),
}));
vi.mock("./preview-canvas", () => ({
  PreviewCanvas: ({
    onIntent,
    device,
    onDeviceChange,
  }: {
    onIntent: (target: EditorTarget) => void;
    device: string;
    onDeviceChange: (device: "mobile" | "desktop") => void;
  }) => (
    <div>
      <span>{device}</span>
      <button
        type="button"
        onClick={() =>
          onIntent({ kind: "specs", variationId: "v1", groupId: "g1" })
        }
      >
        Selecionar especificação
      </button>
      <button type="button" onClick={() => onDeviceChange("desktop")}>
        Desktop
      </button>
    </div>
  ),
}));
vi.mock("./product-editor-layout", () => ({
  ProductEditorLayout: ({
    preview,
    panel,
  }: {
    preview: React.ReactNode;
    panel: React.ReactNode;
  }) => (
    <div>
      {preview}
      {panel}
    </div>
  ),
}));

import { ProductWizard } from "./wizard";

beforeEach(() => {
  mocks.firstPath = undefined;
  for (const mock of [
    mocks.push,
    mocks.saveDraft,
    mocks.publish,
    mocks.delete,
    mocks.preview,
  ])
    mock.mockReset();
});

describe("ProductWizard", () => {
  it("keeps draft actions visible and lets Escape return a preview drill-in to its section", () => {
    render(<ProductWizard mode="create" />);

    expect(
      screen.getByRole("button", { name: "Salvar rascunho" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Publicar" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));
    expect(mocks.saveDraft).toHaveBeenCalledOnce();

    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar especificação" }),
    );
    expect(screen.getByTestId("selection")).toHaveTextContent(
      JSON.stringify({ kind: "specs", variationId: "v1", groupId: "g1" }),
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByTestId("selection")).toHaveTextContent(
      JSON.stringify({ kind: "specs", variationId: "v1", groupId: undefined }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Desktop" }));
    expect(screen.getByText("desktop")).toBeInTheDocument();
  });

  it("moves focus to product specifications when a server validation error points to variants", async () => {
    mocks.firstPath = "variants.v1.attributes.power";
    render(<ProductWizard mode="create" />);

    await waitFor(() =>
      expect(screen.getByTestId("selection")).toHaveTextContent(
        JSON.stringify({ kind: "specs" }),
      ),
    );
  });
});
