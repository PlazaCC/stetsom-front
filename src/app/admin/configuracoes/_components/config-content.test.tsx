import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrvalApiError } from "@/api/stetsom/orval-client";

const mocks = vi.hoisted(() => ({
  config: undefined as unknown,
  loading: false,
  refetch: vi.fn(),
  patch: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  apiError: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiConfig: () => ({
    data: mocks.config,
    isLoading: mocks.loading,
    refetch: mocks.refetch,
  }),
}));
vi.mock("@/api/stetsom/endpoints/config/config", () => ({
  patchApiConfig: mocks.patch,
}));
vi.mock("@tanstack/react-query", () => ({
  useMutation: (options: { mutationFn: (body: never) => unknown }) => ({
    isPending: false,
    mutate: async (
      body: unknown,
      callbacks: { onSuccess?: () => void; onError?: (error: Error) => void },
    ) => {
      try {
        await options.mutationFn(body as never);
        callbacks.onSuccess?.();
      } catch (error) {
        callbacks.onError?.(error as Error);
      }
    },
  }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.success, error: mocks.error },
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ apiError: mocks.apiError }),
}));
vi.mock("next/image", () => ({
  default: ({ src }: { src: string }) => (
    <span data-testid="logo-preview" data-src={src} />
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    children,
    footer,
  }: React.PropsWithChildren<{ footer: React.ReactNode }>) => (
    <main>
      {children}
      <footer>{footer}</footer>
    </main>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-form-section", () => ({
  AdminFormSection: ({
    title,
    children,
  }: React.PropsWithChildren<{ title: string }>) => (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  ),
  AdminFormSectionContent: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  AdminFormSectionTitle: ({ title }: { title: string }) => <h3>{title}</h3>,
}));
vi.mock("@/app/admin/_components/crud/admin-input", () => ({
  AdminInput: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
  AdminLabel: (props: React.LabelHTMLAttributes<HTMLLabelElement>) => (
    <label {...props} />
  ),
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onPrimary,
    primaryLabel,
  }: {
    onPrimary: () => void;
    primaryLabel: string;
  }) => <button onClick={onPrimary}>{primaryLabel}</button>,
}));
vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryAssetPicker: ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: { file_url?: string };
    onChange: (asset: { file_url: string } | null) => void;
  }) => (
    <div>
      <span>
        {label}:{value.file_url ?? "sem logo"}
      </span>
      <button onClick={() => onChange({ file_url: "/logo-new.svg" })}>
        Escolher {label}
      </button>
      <button onClick={() => onChange(null)}>Remover {label}</button>
    </div>
  ),
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input
      {...props}
      aria-label={
        props.id ? undefined : (props.placeholder ?? props.type ?? "text")
      }
    />
  ),
}));

import { ConfigContent } from "./config-content";

const config = {
  company_name: "Stetsom",
  company_email: "contato@stetsom.com",
  company_phone: "123",
  company_whatsapp: "456",
  company_address: "Brasil",
  social_links: [
    {
      id: "instagram",
      name: "Instagram",
      url: "https://instagram.com/stetsom",
      icon: "instagram",
    },
  ],
  logo_dark: { en: "/dark-en.svg" },
  logo_white: { es: "/white-es.svg" },
};

describe("ConfigContent", () => {
  beforeEach(() => {
    mocks.config = config;
    mocks.loading = false;
    mocks.refetch.mockReset();
    mocks.patch.mockReset().mockResolvedValue(undefined);
    mocks.success.mockReset();
    mocks.error.mockReset();
    mocks.apiError.mockReset();
  });

  it("shows loading and retry states before configuration is available", () => {
    mocks.loading = true;
    const { rerender } = render(<ConfigContent activeTab="empresa" />);
    expect(
      screen.getByRole("status", { name: "Carregando formulário" }),
    ).toBeInTheDocument();
    mocks.loading = false;
    mocks.config = undefined;
    rerender(<ConfigContent activeTab="empresa" />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(mocks.refetch).toHaveBeenCalled();
  });

  it("edits company details and saves the settings payload", async () => {
    render(<ConfigContent activeTab="empresa" />);
    expect(
      screen.getByRole("heading", { name: "Contato e endereço" }),
    ).toBeInTheDocument();
    for (const name of [
      "Nome da empresa",
      "E-mail",
      "Telefone",
      "WhatsApp",
      "Endereço",
    ]) {
      expect(screen.getByRole("textbox", { name })).toBeInTheDocument();
    }
    fireEvent.change(screen.getAllByRole("textbox")[0]!, {
      target: { value: "Stetsom Brasil" },
    });
    const whatsapp = screen.getByRole("textbox", { name: "WhatsApp" });
    const save = screen.getByRole("button", { name: "Salvar configurações" });
    fireEvent.change(whatsapp, { target: { value: "+55 18 91234-5678" } });
    fireEvent.click(save);
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith(
        expect.objectContaining({
          company_name: "Stetsom Brasil",
          company_email: "contato@stetsom.com",
          company_whatsapp: "+55 18 91234-5678",
          company_address: "Brasil",
        }),
      ),
    );
    expect(mocks.success).toHaveBeenCalledWith(
      "Configurações salvas com sucesso",
    );

    fireEvent.change(whatsapp, { target: { value: "" } });
    fireEvent.click(save);
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenLastCalledWith(
        expect.objectContaining({ company_whatsapp: "" }),
      ),
    );
  });

  it("keeps one canonical logo URL and normalizes selected locales before saving", async () => {
    render(<ConfigContent activeTab="identidade-visual" />);
    expect(screen.getByText("Logo do site:/dark-en.svg")).toBeInTheDocument();
    expect(screen.getByText("Logo do site:/white-es.svg")).toBeInTheDocument();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Escolher Logo do site" })[0]!,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar configurações" }),
    );
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith(
        expect.objectContaining({
          logo_dark: { pt: "/logo-new.svg" },
          logo_white: { pt: "/white-es.svg" },
        }),
      ),
    );
  });

  it("saves editable social links and reports save errors to the user", async () => {
    const user = userEvent.setup();
    mocks.patch.mockRejectedValue(new Error("offline"));
    render(<ConfigContent activeTab="redes-sociais" />);
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "TikTok" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Link" }), {
      target: { value: "https://tiktok.com/@stetsom" },
    });
    await user.click(screen.getByRole("combobox", { name: "Logo de TikTok" }));
    await user.click(await screen.findByRole("option", { name: "TikTok" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar configurações" }),
    );
    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith(
        expect.objectContaining({
          social_links: [
            {
              id: "instagram",
              name: "TikTok",
              url: "https://tiktok.com/@stetsom",
              icon: "tiktok",
            },
          ],
        }),
      ),
    );
    expect(mocks.apiError).toHaveBeenCalledWith(
      expect.any(Error),
      "Não foi possível salvar as configurações.",
    );
  });

  it("shows API field errors beside their inputs and clears them on edit", async () => {
    mocks.patch.mockRejectedValue(
      new OrvalApiError(400, "VALIDATION_ERROR", "Revise os campos.", {
        unavailable_field: "Revise também as configurações avançadas.",
        company_email: "Informe um e-mail válido.",
      }),
    );
    render(<ConfigContent activeTab="empresa" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Salvar configurações" }),
    );

    expect(
      await screen.findByText("Informe um e-mail válido."),
    ).toHaveAttribute("role", "alert");
    expect(
      screen.getByText(
        "unavailable_field: Revise também as configurações avançadas.",
      ),
    ).toHaveAttribute("id", "config-unmapped-field-errors");
    const email = screen.getByRole("textbox", { name: "E-mail" });
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAttribute("aria-describedby", "company-email-error");

    fireEvent.change(email, { target: { value: "novo@stetsom.com" } });
    expect(
      screen.queryByText("Informe um e-mail válido."),
    ).not.toBeInTheDocument();
  });

  it("reorders social links with the arrow controls and saves that order", async () => {
    mocks.config = {
      ...config,
      social_links: [
        ...config.social_links,
        {
          id: "tiktok",
          name: "TikTok",
          url: "https://tiktok.com/@stetsom",
          icon: "tiktok",
        },
      ],
    };
    render(<ConfigContent activeTab="redes-sociais" />);

    expect(screen.getAllByRole("button", { name: "Reordenar" })).toHaveLength(
      2,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Mover TikTok para cima" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Salvar configurações" }),
    );

    await waitFor(() =>
      expect(mocks.patch).toHaveBeenCalledWith(
        expect.objectContaining({
          social_links: [
            expect.objectContaining({ id: "tiktok" }),
            expect.objectContaining({ id: "instagram" }),
          ],
        }),
      ),
    );
  });
});
