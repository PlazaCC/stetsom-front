import {
  act,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WarrantyFloatConfig } from "@/api/stetsom/model";
import { OrvalApiError } from "@/api/stetsom/orval-client";

const { configQuery, patchConfig, refetch, toast, onStateChange } = vi.hoisted(
  () => ({
    configQuery: vi.fn(),
    patchConfig: vi.fn(),
    refetch: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn(), apiError: vi.fn() },
    onStateChange: vi.fn(),
  }),
);

vi.mock("@/api/stetsom", () => ({
  getGetApiConfigQueryKey: () => ["config"],
  useGetApiConfig: configQuery,
}));
vi.mock("@/api/stetsom/endpoints/config/config", () => ({
  patchApiConfig: patchConfig,
}));
vi.mock("@/hooks/use-admin-toast", () => ({ useAdminToast: () => toast }));

import { WarrantyFloatPanel } from "./warranty-float-panel";

const config: WarrantyFloatConfig = {
  enabled: true,
  label: { pt: "Garantia", en: "Warranty" },
  href: {
    pt: "https://stetsom.com.br/garantia",
    en: "https://example.com/warranty",
  },
  visible_on: {
    home: true,
    catalog: true,
    category: true,
    product: true,
    about: false,
    support: false,
  },
};

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <WarrantyFloatPanel onStateChange={onStateChange} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  configQuery.mockReturnValue({
    data: { warranty_float: config },
    isError: false,
    isLoading: false,
    refetch,
  });
  patchConfig.mockResolvedValue({});
});

describe("WarrantyFloatPanel", () => {
  it("edits label and destination with independent locale selectors and saves the full config", async () => {
    renderPanel();

    expect(screen.getAllByRole("tab")).toHaveLength(6);
    expect(screen.getAllByRole("tablist")).toHaveLength(2);
    fireEvent.click(
      within(
        screen.getByRole("tablist", { name: "Idioma de Texto do botão" }),
      ).getByRole("tab", { name: /EN/ }),
    );
    fireEvent.click(
      within(
        screen.getByRole("tablist", {
          name: "Idioma de URL do sistema de garantia",
        }),
      ).getByRole("tab", { name: /EN/ }),
    );
    const textFields = screen.getAllByRole("textbox");
    expect(textFields).toHaveLength(2);
    expect(textFields[0]).toHaveValue("Warranty");
    expect(textFields[1]).toHaveValue("https://example.com/warranty");
    fireEvent.change(textFields[0]!, {
      target: { value: "Garantia Stetsom" },
    });
    fireEvent.change(textFields[1]!, {
      target: { value: "https://stetsom.com.br/warranty" },
    });

    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ dirty: true, isPending: false }),
    );
    const save = onStateChange.mock.lastCall?.[0].save as
      | (() => void)
      | undefined;
    expect(save).toBeTypeOf("function");
    await act(async () => {
      save?.();
      await Promise.resolve();
    });

    await waitFor(() =>
      expect(patchConfig).toHaveBeenCalledWith({
        warranty_float: {
          ...config,
          label: { pt: "Garantia", en: "Garantia Stetsom" },
          href: {
            pt: "https://stetsom.com.br/garantia",
            en: "https://stetsom.com.br/warranty",
          },
        },
      }),
    );
    expect(toast.success).toHaveBeenCalledWith(
      "Configuração de garantia salva com sucesso",
    );
  });

  it("offers retry when the configuration has not been created yet", () => {
    configQuery.mockReturnValue({
      data: undefined,
      isError: false,
      isLoading: false,
      refetch,
    });
    renderPanel();

    expect(
      screen.getByText("A configuração de garantia ainda não foi cadastrada."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("shows localized API field errors when saving fails", async () => {
    patchConfig.mockRejectedValue(
      new OrvalApiError(422, "VALIDATION_ERROR", "Revise os campos", {
        "href.pt": "Informe uma URL HTTPS válida.",
      }),
    );
    renderPanel();
    const urlInput = screen.getByRole("textbox", { name: /URL do sistema/ });
    urlInput.scrollIntoView = vi.fn();

    const save = onStateChange.mock.lastCall?.[0].save as
      | (() => void)
      | undefined;
    await act(async () => {
      save?.();
      await Promise.resolve();
    });

    expect(
      await screen.findByText("Informe uma URL HTTPS válida."),
    ).toBeInTheDocument();
    expect(urlInput).toHaveAttribute("aria-invalid", "true");
    expect(toast.apiError).toHaveBeenCalledWith(
      expect.any(OrvalApiError),
      "Não foi possível salvar a configuração de garantia",
    );
  });
});
