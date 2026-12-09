import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LibraryAsset } from "@/api/stetsom/model";
import { OrvalApiError } from "@/api/stetsom/orval-client";

const mocks = vi.hoisted(() => ({
  patch: vi.fn(),
  success: vi.fn(),
  apiError: vi.fn(),
}));
vi.mock("@/api/stetsom", () => ({ patchApiLibraryId: mocks.patch }));
vi.mock("@tanstack/react-query", () => ({
  useMutation: (options: {
    mutationFn: (value: never) => unknown;
    onSuccess?: () => void;
    onError?: (error: Error) => void;
  }) => ({
    isPending: false,
    mutate: async (value: unknown) => {
      try {
        await options.mutationFn(value as never);
        options.onSuccess?.();
      } catch (error) {
        options.onError?.(error as Error);
      }
    },
  }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ success: mocks.success, apiError: mocks.apiError }),
}));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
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
vi.mock("@/components/ui/field", () => ({
  Field: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  FieldLabel: ({
    children,
    htmlFor,
  }: React.PropsWithChildren<{ htmlFor: string }>) => (
    <label htmlFor={htmlFor}>{children}</label>
  ),
}));
vi.mock("@/components/ui/tabs", () => {
  const Context = React.createContext<{
    value: string;
    onValueChange: (value: string) => void;
  }>({ value: "data", onValueChange: () => {} });
  return {
    Tabs: ({
      value,
      onValueChange,
      children,
    }: React.PropsWithChildren<{
      value: string;
      onValueChange: (value: string) => void;
    }>) => (
      <Context.Provider value={{ value, onValueChange }}>
        {children}
      </Context.Provider>
    ),
    TabsList: ({ children }: React.PropsWithChildren) => <nav>{children}</nav>,
    TabsTrigger: ({
      value,
      children,
    }: React.PropsWithChildren<{ value: string }>) => {
      const context = React.useContext(Context);
      return (
        <button type="button" onClick={() => context.onValueChange(value)}>
          {children}
        </button>
      );
    },
    TabsContent: ({
      value,
      children,
    }: React.PropsWithChildren<{ value: string }>) => {
      const context = React.useContext(Context);
      return context.value === value ? <div>{children}</div> : null;
    },
  };
});
vi.mock("@/app/admin/_components/crud/admin-input", () => ({
  AdminInput: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
  AdminLabel: ({
    children,
    ...props
  }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
    <label {...props}>{children}</label>
  ),
  AdminSelect: (props: React.SelectHTMLAttributes<HTMLSelectElement>) => (
    <select {...props} />
  ),
}));
vi.mock("@/app/admin/_components/crud/i18n-input", () => ({
  I18nInput: ({
    value,
    onChange,
    errors,
  }: {
    value: { pt: string; en?: string; es?: string };
    onChange: (value: { pt: string; en?: string; es?: string }) => void;
    errors?: { pt?: string };
  }) => (
    <>
      <input
        aria-label="Texto alternativo"
        value={value.pt}
        onChange={(event) => onChange({ ...value, pt: event.target.value })}
      />
      {errors?.pt && <p>{errors.pt}</p>}
    </>
  ),
}));
vi.mock("./asset-versions-tab", () => ({
  AssetVersionsTab: () => <div>Versões do arquivo</div>,
}));
vi.mock("./asset-redirects-tab", () => ({
  AssetRedirectsTab: () => <div>Redirecionamentos do arquivo</div>,
}));

import { EditAssetDialog } from "./edit-asset-dialog";

const asset = {
  id: "asset-1",
  filename: "manual.webp",
  type: "IMAGE",
  alt: { pt: "Manual", en: "Manual" },
  tags: ["antiga"],
  redirect_paths: ["/manuais/antigo"],
  versions: [],
  current_version_id: "v1",
} as unknown as LibraryAsset;

describe("EditAssetDialog", () => {
  beforeEach(() => {
    mocks.patch.mockReset().mockResolvedValue({});
    mocks.success.mockReset();
    mocks.apiError.mockReset();
  });

  it("saves normalized tags and locale-aware alt text then notifies the caller", async () => {
    const onSaved = vi.fn();
    render(
      <EditAssetDialog asset={asset} onClose={vi.fn()} onSaved={onSaved} />,
    );
    expect(
      screen.getByRole("heading", { name: "manual.webp" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Texto alternativo"), {
      target: { value: "Manual de instalação" },
    });
    fireEvent.change(screen.getByLabelText("Tags (separadas por vírgula)"), {
      target: { value: " guia, áudio, ," },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith("asset-1", {
        type: undefined,
        alt: { pt: "Manual de instalação", en: "Manual" },
        tags: ["guia", "áudio"],
        redirect_paths: ["/manuais/antigo"],
      }),
    );
    expect(mocks.success).toHaveBeenCalledWith("Asset atualizado");
    expect(onSaved).toHaveBeenCalled();
  });

  it("requires Portuguese alt text when another locale is present", async () => {
    render(
      <EditAssetDialog asset={asset} onClose={vi.fn()} onSaved={vi.fn()} />,
    );
    fireEvent.change(screen.getByLabelText("Texto alternativo"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByText(
        "Informe o texto em português antes de preencher outros idiomas.",
      ),
    ).toBeInTheDocument();
    expect(mocks.patch).not.toHaveBeenCalled();
  });

  it("shows version and redirect tools and reports save errors", async () => {
    const onClose = vi.fn();
    mocks.patch.mockRejectedValue(new Error("offline"));
    render(
      <EditAssetDialog asset={asset} onClose={onClose} onSaved={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Versões/ }));
    expect(screen.getByText("Versões do arquivo")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Redirecionamentos/ }));
    expect(
      screen.getByText("Redirecionamentos do arquivo"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dados" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível salvar o asset",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("opens the redirects tab and shows API errors for redirect paths", async () => {
    mocks.patch.mockRejectedValueOnce(
      new OrvalApiError(422, "VALIDATION_ERROR", "Revise os dados.", {
        redirect_paths: "Este caminho já está associado a outro arquivo.",
      }),
    );
    render(
      <EditAssetDialog asset={asset} onClose={vi.fn()} onSaved={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByText(
        "Este caminho já está associado a outro arquivo.",
      ),
    ).toHaveAttribute("role", "alert");
    expect(
      screen.getByText("Redirecionamentos do arquivo"),
    ).toBeInTheDocument();
  });

  it("opens the data tab and shows API errors for asset fields", async () => {
    mocks.patch.mockRejectedValueOnce(
      new OrvalApiError(422, "VALIDATION_ERROR", "Revise os dados.", {
        "alt.pt": "O texto alternativo é obrigatório.",
      }),
    );
    render(
      <EditAssetDialog asset={asset} onClose={vi.fn()} onSaved={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Redirecionamentos/ }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByText("O texto alternativo é obrigatório."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Redirecionamentos do arquivo"),
    ).not.toBeInTheDocument();
  });

  it("keeps cross-tab API errors discoverable while either tab is open", async () => {
    mocks.patch.mockRejectedValueOnce(
      new OrvalApiError(422, "VALIDATION_ERROR", "Revise os dados.", {
        "alt.pt": "O texto alternativo é obrigatório.",
        redirect_paths: "Este caminho já está associado a outro arquivo.",
      }),
    );
    render(
      <EditAssetDialog asset={asset} onClose={vi.fn()} onSaved={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(
      await screen.findByText(
        "Revise os campos indicados nas abas Dados e Redirecionamentos.",
      ),
    ).toHaveAttribute("role", "alert");
    expect(
      screen.getByText("O texto alternativo é obrigatório."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Redirecionamentos/ }));
    expect(
      screen.getByText("Este caminho já está associado a outro arquivo."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Revise os campos indicados nas abas Dados e Redirecionamentos.",
      ),
    ).toBeInTheDocument();
  });
});
