import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
  useGetApiLibraryId: (id: string) => ({
    data: id
      ? {
          current_version_id: "v1",
          versions: [{ version_id: "v1", file_url: `/media/${id}.webp` }],
        }
      : undefined,
  }),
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
  AdminLabel: ({ children }: React.PropsWithChildren) => (
    <label>{children}</label>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-product-picker", () => ({
  AdminProductPicker: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (value: string) => void;
  }) => (
    <button onClick={() => onChange("product-1")}>
      {value || "Selecionar produto"}
    </button>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-reorder-field", () => ({
  AdminReorderField: ({
    label,
    renderItem,
    items,
  }: {
    label: string;
    renderItem: (
      item: { id: string; name: string; status: string },
      state: { isCurrent: boolean },
    ) => React.ReactNode;
    items: { id: string; name: string; status: string }[];
  }) => (
    <div>
      <span>{label}</span>
      {items.map((item) => (
        <div key={item.id}>
          {renderItem(item, { isCurrent: item.id === "banner-1" })}
        </div>
      ))}
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-field-error", () => ({
  AdminFieldError: ({ message }: { message?: string }) =>
    message ? <p role="alert">{message}</p> : null,
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onBack,
    onPrimary,
    primaryLabel,
    deleteAction,
  }: {
    onBack: () => void;
    onPrimary: () => void;
    primaryLabel: string;
    deleteAction?: { label: string; onConfirm: () => void };
  }) => (
    <div>
      <button onClick={onBack}>Voltar</button>
      <button onClick={onPrimary}>{primaryLabel}</button>
      {deleteAction && (
        <button onClick={deleteAction.onConfirm}>{deleteAction.label}</button>
      )}
    </div>
  ),
}));
vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content: string }) => <span>{content}</span>,
}));
vi.mock("@/components/editor/block-text/rich-i18n-input", () => ({
  RichI18nInput: ({
    label,
    value,
    onChange,
    availableLocales,
  }: {
    label: string;
    value: { pt: string; en?: string };
    onChange: (value: { pt: string; en?: string }) => void;
    availableLocales: readonly string[];
  }) => (
    <div>
      <span>{availableLocales.join(",")}</span>
      <label>
        {label}
        <input
          aria-label={label}
          value={value.pt}
          onChange={(event) => onChange({ ...value, pt: event.target.value })}
        />
      </label>
    </div>
  ),
}));
vi.mock("@/components/ui/switch", () => ({
  Switch: ({
    checked,
    disabled,
    onCheckedChange,
    "aria-label": label,
  }: {
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
    "aria-label"?: string;
  }) => (
    <input
      aria-label={label}
      role="switch"
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}));
vi.mock("@/app/admin/_components/crud/status-badge", () => ({
  StatusBadge: ({ status, label }: { status: string; label?: string }) => (
    <span>{label ?? status}</span>
  ),
}));
vi.mock("@/app/admin/_components/crud/library-asset-picker", () => ({
  LibraryAssetPicker: ({
    fieldPath,
    value,
    onChange,
  }: {
    fieldPath: string;
    value: { library_id?: string } | null;
    onChange: (asset: { library_id: string } | null) => void;
  }) => (
    <div>
      <span>
        {fieldPath}:{value?.library_id ?? "sem imagem"}
      </span>
      <button onClick={() => onChange({ library_id: `${fieldPath}-asset` })}>
        Escolher {fieldPath}
      </button>
      <button onClick={() => onChange(null)}>Limpar {fieldPath}</button>
    </div>
  ),
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
}));
vi.mock("@/components/ui/select", () => {
  function SelectContent({ children }: React.PropsWithChildren) {
    return <>{children}</>;
  }
  function SelectItem({
    value,
    children,
    onValueChange,
  }: React.PropsWithChildren<{
    value: string;
    onValueChange?: (value: string) => void;
  }>) {
    return (
      <button type="button" onClick={() => onValueChange?.(value)}>
        {children}
      </button>
    );
  }
  function Select({
    value,
    onValueChange,
    children,
  }: React.PropsWithChildren<{
    value: string;
    onValueChange: (value: string | undefined) => void;
  }>) {
    return (
      <div data-select={value}>
        {React.Children.map(children, (child) =>
          React.isValidElement(child) && child.type === SelectContent
            ? React.cloneElement(
                child as React.ReactElement<{ children: React.ReactNode }>,
                {
                  children: React.Children.map(
                    (child as React.ReactElement<{ children: React.ReactNode }>)
                      .props.children,
                    (item) =>
                      React.isValidElement(item)
                        ? React.cloneElement(
                            item as React.ReactElement<{
                              onValueChange?: (value: string) => void;
                            }>,
                            { onValueChange },
                          )
                        : item,
                  ),
                },
              )
            : child,
        )}
      </div>
    );
  }
  return {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger: () => null,
    SelectValue: () => null,
  };
});

import {
  BANNER_IMAGE_HINTS,
  BannerForm,
  EMPTY_FORM_STATE,
  bannerToFormState,
  formatDateRange,
} from "./banner-form";
import type { Banner } from "@/api/stetsom/model";

describe("BannerForm", () => {
  it("preserves scheduled instants and formats all date-range combinations", () => {
    const banner = {
      name: "Oferta",
      status: "ACTIVE",
      title: { pt: "Oferta" },
      desktop_image_library_id: "asset",
      available_locales: ["en"],
      display_from: "2026-01-02T12:00:00.000Z",
      display_until: null,
    } as unknown as Banner;
    const draft = bannerToFormState(banner);
    expect(draft.available_locales).toEqual(["en"]);
    expect(draft.display_from).toBe("2026-01-02T12:00:00.000Z");
    expect(draft.display_until).toBe("");
    expect(formatDateRange()).toBe("—");
    expect(formatDateRange("2026-01-02T00:00:00", undefined)).toMatch(
      /^A partir de/,
    );
    expect(formatDateRange(undefined, "2026-01-02T00:00:00")).toMatch(/^Até/);
    expect(
      formatDateRange("2026-01-02T00:00:00", "2026-01-03T00:00:00"),
    ).toContain(" – ");
    expect(
      bannerToFormState({ ...banner, display_from: "invalid" } as Banner)
        .display_from,
    ).toBe("invalid");
  });

  it("limits the title editor to selected languages and keeps one available", () => {
    const onDraftChange = vi.fn();
    const { rerender } = render(
      <BannerForm
        draft={{ ...EMPTY_FORM_STATE, available_locales: ["pt", "en"] }}
        isCreating
        isSaving={false}
        onDraftChange={onDraftChange}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText("pt,en")).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: "Disponível em Português" }),
    ).toBeEnabled();
    fireEvent.click(
      screen.getByRole("switch", { name: "Disponível em Inglês" }),
    );
    expect(onDraftChange).toHaveBeenCalledWith("available_locales", ["pt"]);
    rerender(
      <BannerForm
        draft={{ ...EMPTY_FORM_STATE, available_locales: ["pt"] }}
        isCreating
        isSaving={false}
        onDraftChange={onDraftChange}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("switch", { name: "Disponível em Português" }),
    ).toBeDisabled();
  });

  it("switches between product and custom URL destinations and updates translated preview", () => {
    const onDraftChange = vi.fn();
    const draft = {
      ...EMPTY_FORM_STATE,
      name: "Oferta",
      href: "/promo",
      title: { pt: "Grande oferta" },
      label: "LANÇAMENTO",
    };
    render(
      <BannerForm
        draft={draft}
        isCreating
        isSaving={false}
        onDraftChange={onDraftChange}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText("Grande oferta")).toBeInTheDocument();
    expect(screen.getByText("LANÇAMENTO")).toBeInTheDocument();
    fireEvent.change(
      screen.getByPlaceholderText("https://exemplo.com/promocao"),
      { target: { value: "/nova-oferta" } },
    );
    expect(onDraftChange).toHaveBeenCalledWith("href", "/nova-oferta");
    fireEvent.click(screen.getByRole("button", { name: "Associar produto" }));
    expect(onDraftChange).toHaveBeenCalledWith("href", "");
    fireEvent.click(screen.getByRole("button", { name: "Selecionar produto" }));
    expect(onDraftChange).toHaveBeenCalledWith("product_id", "product-1");
    expect(screen.getByPlaceholderText("?utm_source=home")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Link personalizado" }));
    expect(onDraftChange).toHaveBeenCalledWith("product_id", "");
    expect(onDraftChange).toHaveBeenCalledWith("link_url", "");
    fireEvent.click(screen.getByRole("button", { name: "Sem link" }));
    expect(onDraftChange).toHaveBeenCalledWith("href", "");
    expect(onDraftChange).toHaveBeenCalledWith("link_url", "");
    expect(
      screen.queryByPlaceholderText("https://exemplo.com/promocao"),
    ).not.toBeInTheDocument();
    expect(BANNER_IMAGE_HINTS.mobile).toContain("1080 × 1440 px");
  });

  it("picks desktop and mobile assets, shows date errors and supports edit actions and reorder", async () => {
    const onDraftChange = vi.fn();
    const onDelete = vi.fn();
    const onReorder = vi.fn().mockResolvedValue(undefined);
    const draft = {
      ...EMPTY_FORM_STATE,
      name: "Banner existente",
      status: "SCHEDULED" as const,
      desktop_image_library_id: "desktop",
      mobile_image_library_id: "mobile",
    };
    render(
      <BannerForm
        draft={draft}
        isCreating={false}
        isSaving={false}
        isDeleting
        onDraftChange={onDraftChange}
        onSave={vi.fn()}
        onCancel={vi.fn()}
        onDelete={onDelete}
        banners={[
          {
            id: "banner-1",
            name: "Salvo",
            status: "ACTIVE",
            desktop_image_url: "/saved.webp",
          } as Banner,
        ]}
        currentBannerId="banner-1"
        onReorderChange={onReorder}
        errors={{
          display_from: "Data inválida",
          desktop_image_library_id: "Selecione uma imagem",
        }}
      />,
    );
    expect(screen.getByText("Prévia — Mobile")).toBeInTheDocument();
    expect(screen.getByAltText("Preview desktop")).toHaveAttribute(
      "src",
      "/media/desktop.webp",
    );
    expect(screen.getByAltText("Preview mobile")).toHaveAttribute(
      "src",
      "/media/mobile.webp",
    );
    expect(screen.getByText("Data inválida")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Escolher desktop_image_library_id" }),
    );
    expect(onDraftChange).toHaveBeenCalledWith(
      "desktop_image_library_id",
      "desktop_image_library_id-asset",
    );
    expect(screen.getByText("Posição no carrossel")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Excluir banner" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Excluir banner" }));
    expect(onDelete).toHaveBeenCalled();
  });

  it("shows an empty preview until media is selected and clears optional mobile media", () => {
    const onDraftChange = vi.fn();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const { container } = render(
      <BannerForm
        draft={EMPTY_FORM_STATE}
        isCreating
        isSaving={false}
        onDraftChange={onDraftChange}
        onSave={onSave}
        onCancel={onCancel}
      />,
    );

    expect(screen.queryByAltText("Preview desktop")).not.toBeInTheDocument();
    expect(screen.queryByText("Prévia — Mobile")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Escolher mobile_image_library_id" }),
    );
    expect(onDraftChange).toHaveBeenCalledWith(
      "mobile_image_library_id",
      "mobile_image_library_id-asset",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Limpar mobile_image_library_id" }),
    );
    expect(onDraftChange).toHaveBeenLastCalledWith(
      "mobile_image_library_id",
      "",
    );

    expect(
      container.querySelector<HTMLInputElement>('input[name="display_from"]'),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Criar banner" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(onSave).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
