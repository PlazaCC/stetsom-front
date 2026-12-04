import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WarrantyFloatConfig } from "@/api/stetsom/model";

const { configQuery, patchConfig, refetch, toast, onStateChange } = vi.hoisted(
  () => ({
    configQuery: vi.fn(),
    patchConfig: vi.fn(),
    refetch: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn() },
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
  it("edits the label and destination together in one locale and saves the full config", async () => {
    renderPanel();

    expect(screen.getAllByRole("tab")).toHaveLength(3);
    fireEvent.click(screen.getByRole("tab", { name: /EN/ }));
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
});
