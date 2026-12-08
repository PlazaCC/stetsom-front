import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Banner } from "@/api/stetsom/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  reorder: vi.fn(),
}));
const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  apiError: vi.fn(),
}));
const router = vi.hoisted(() => ({ push: vi.fn() }));
const formErrors = vi.hoisted(() => ({
  errors: {},
  capture: vi.fn(),
  clear: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  postApiBanners: api.create,
  patchApiBannersId: api.update,
  deleteApiBannersId: api.remove,
  patchApiBannersIdPosition: api.reorder,
  getGetApiBannersQueryKey: () => ["banners"],
}));
vi.mock("@/hooks/use-admin-toast", () => ({ useAdminToast: () => toast }));
vi.mock("@/lib/forms/api-form-errors", () => ({
  useApiFormErrors: () => formErrors,
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("./banner-form", async () => {
  const actual =
    await vi.importActual<typeof import("./banner-form")>("./banner-form");
  return {
    ...actual,
    BannerForm: ({
      draft,
      onDraftChange,
      onSave,
      onCancel,
      onDelete,
      onReorderChange,
      banners,
    }: {
      draft: typeof actual.EMPTY_FORM_STATE;
      onDraftChange: (
        key: keyof typeof actual.EMPTY_FORM_STATE,
        value: never,
      ) => void;
      onSave: () => void;
      onCancel: () => void;
      onDelete?: () => void;
      onReorderChange?: (banners: Banner[]) => void;
      banners: Banner[];
      currentBannerId?: string;
    }) => (
      <div>
        <input
          aria-label="Nome"
          value={draft.name}
          onChange={(event) =>
            onDraftChange("name", event.target.value as never)
          }
        />
        <input
          aria-label="Imagem desktop"
          value={draft.desktop_image_library_id}
          onChange={(event) =>
            onDraftChange(
              "desktop_image_library_id",
              event.target.value as never,
            )
          }
        />
        <input
          aria-label="Link"
          value={draft.href}
          onChange={(event) =>
            onDraftChange("href", event.target.value as never)
          }
        />
        <input
          aria-label="Produto"
          value={draft.product_id}
          onChange={(event) =>
            onDraftChange("product_id", event.target.value as never)
          }
        />
        <input
          aria-label="Link do produto"
          value={draft.link_url}
          onChange={(event) =>
            onDraftChange("link_url", event.target.value as never)
          }
        />
        <input
          aria-label="Idiomas disponíveis"
          value={draft.available_locales.join(",")}
          onChange={(event) =>
            onDraftChange(
              "available_locales",
              event.target.value.split(",").filter(Boolean) as never,
            )
          }
        />
        <input
          aria-label="Título PT"
          value={draft.title.pt}
          onChange={(event) =>
            onDraftChange("title", {
              ...draft.title,
              pt: event.target.value,
            } as never)
          }
        />
        <input
          aria-label="Título EN"
          value={draft.title.en ?? ""}
          onChange={(event) =>
            onDraftChange("title", {
              ...draft.title,
              en: event.target.value,
            } as never)
          }
        />
        <select
          aria-label="Status"
          value={draft.status}
          onChange={(event) =>
            onDraftChange("status", event.target.value as never)
          }
        >
          <option value="ACTIVE">Ativo</option>
          <option value="INACTIVE">Inativo</option>
          <option value="SCHEDULED">Agendado</option>
        </select>
        <input
          aria-label="Início"
          type="datetime-local"
          value={draft.display_from}
          onChange={(event) =>
            onDraftChange(
              "display_from",
              new Date(event.target.value).toISOString() as never,
            )
          }
        />
        <input
          aria-label="Fim"
          type="datetime-local"
          value={draft.display_until}
          onChange={(event) =>
            onDraftChange(
              "display_until",
              new Date(event.target.value).toISOString() as never,
            )
          }
        />
        <button onClick={onSave}>Salvar banner</button>
        <button onClick={onCancel}>Cancelar banner</button>
        {onDelete && <button onClick={onDelete}>Excluir banner</button>}
        {onReorderChange && (
          <button onClick={() => onReorderChange([...banners].reverse())}>
            Reordenar banners
          </button>
        )}
        {onReorderChange && (
          <button onClick={() => onReorderChange([])}>
            Reordenar sem alvo
          </button>
        )}
      </div>
    ),
  };
});

import { BannerFormPage } from "./banner-form-page";

function renderForm() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BannerFormPage mode="create" />
    </QueryClientProvider>,
  );
}

function renderEditForm(banner: Banner, banners: Banner[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BannerFormPage mode="edit" banner={banner} banners={banners} />
    </QueryClientProvider>,
  );
}

const bannerRecord = (id: string, order: number): Banner => ({
  id,
  name: `Banner ${id}`,
  desktop_image_library_id: `asset-${id}`,
  status: "ACTIVE",
  available_locales: ["pt"],
  order,
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
  created_by: "admin",
  title: { pt: `Título ${id}` },
  href: "/ofertas",
});

describe("BannerFormPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("validates the draft and creates a localized banner with a whole-day schedule", async () => {
    api.create.mockResolvedValue({ banner: { id: "banner-1" } });
    renderForm();
    fireEvent.change(
      screen.getByRole("textbox", { name: "Idiomas disponíveis" }),
      { target: { value: "pt,en" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));
    expect(toast.error).toHaveBeenCalledWith(
      "Revise o banner antes de salvar",
      expect.stringContaining("Informe o nome do banner."),
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Oferta" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Imagem desktop" }), {
      target: { value: "asset-desktop" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Link" }), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));
    expect(toast.error).toHaveBeenLastCalledWith(
      "Revise o banner antes de salvar",
      expect.stringContaining("O link deve começar"),
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Link" }), {
      target: { value: "/promocao" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Título EN" }), {
      target: { value: "Sale" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));
    expect(toast.error).toHaveBeenLastCalledWith(
      "Revise o banner antes de salvar",
      expect.stringContaining("título em português"),
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Título PT" }), {
      target: { value: "Oferta" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Status" }), {
      target: { value: "SCHEDULED" },
    });
    fireEvent.change(screen.getByLabelText("Início"), {
      target: { value: "2026-12-01T10:00" },
    });
    fireEvent.change(screen.getByLabelText("Fim"), {
      target: { value: "2026-12-02T10:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));

    await waitFor(() =>
      expect(api.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Oferta",
          href: "/promocao",
          product_id: null,
          desktop_image_library_id: "asset-desktop",
          title: { pt: "Oferta", en: "Sale" },
          available_locales: ["pt", "en"],
          display_from: new Date("2026-12-01T10:00").toISOString(),
          display_until: new Date("2026-12-02T10:00").toISOString(),
        }),
      ),
    );
    expect(router.push).toHaveBeenCalledWith("/admin/banners");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("creates a banner without destination and omits schedule dates unless scheduled", async () => {
    api.create.mockResolvedValue({ banner: { id: "banner-without-link" } });
    renderForm();
    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Banner institucional" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Imagem desktop" }), {
      target: { value: "asset-desktop" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));

    await waitFor(() =>
      expect(api.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Banner institucional",
          product_id: null,
          href: null,
          link_url: null,
          status: "ACTIVE",
          display_from: null,
          display_until: null,
        }),
      ),
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("updates, reorders, deletes and cancels an existing banner", async () => {
    const current = bannerRecord("current", 0);
    const other = bannerRecord("other", 1);
    api.update.mockResolvedValue({ banner: current });
    api.reorder.mockResolvedValue({
      positions: [
        { id: "current", order: 1 },
        { id: "other", order: 0 },
      ],
    });
    api.remove.mockResolvedValue({});
    renderEditForm(current, [current, other]);

    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Reordenar banners" }));
    expect(api.reorder).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));
    expect(api.reorder).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Banner atualizado" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));
    await waitFor(() =>
      expect(api.update).toHaveBeenCalledWith(
        "current",
        expect.objectContaining({
          name: "Banner atualizado",
          href: "/ofertas",
          title: { pt: "Título current" },
        }),
      ),
    );
    await waitFor(() =>
      expect(api.reorder).toHaveBeenCalledWith("current", { position: 1 }),
    );
    expect(router.push).toHaveBeenCalledWith("/admin/banners");

    fireEvent.click(screen.getByRole("button", { name: "Reordenar sem alvo" }));
    expect(api.reorder).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Excluir banner" }));
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith("current"));

    fireEvent.click(screen.getByRole("button", { name: "Cancelar banner" }));
    expect(router.push).toHaveBeenLastCalledWith("/admin/banners");
  });

  it("validates product URL fragments and maps optional fields for product destinations", async () => {
    api.create.mockResolvedValue({ banner: { id: "product-banner" } });
    renderForm();

    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Lançamento" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Imagem desktop" }), {
      target: { value: "desktop-asset" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Produto" }), {
      target: { value: "product-1" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Link do produto" }), {
      target: { value: "https://example.test/path" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));
    expect(toast.error).toHaveBeenLastCalledWith(
      "Revise o banner antes de salvar",
      expect.stringContaining("parâmetros da URL"),
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Link do produto" }), {
      target: { value: "?campaign=summer" },
    });
    fireEvent.change(
      screen.getByRole("textbox", { name: "Idiomas disponíveis" }),
      { target: { value: "pt,es" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));

    await waitFor(() =>
      expect(api.create).toHaveBeenCalledWith(
        expect.objectContaining({
          product_id: "product-1",
          href: null,
          link_url: "?campaign=summer",
          title: null,
          mobile_image_library_id: null,
          available_locales: ["pt", "es"],
          display_from: null,
          display_until: null,
        }),
      ),
    );
  });

  it("keeps the form open and reports create and delete failures", async () => {
    api.create.mockRejectedValueOnce(new Error("create failed"));
    renderForm();

    fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), {
      target: { value: "Oferta" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Imagem desktop" }), {
      target: { value: "desktop-asset" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Link" }), {
      target: { value: "/oferta" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar banner" }));

    await waitFor(() =>
      expect(formErrors.capture).toHaveBeenCalledWith(expect.any(Error)),
    );
    expect(toast.apiError).toHaveBeenCalledWith(
      expect.any(Error),
      "Não foi possível criar o banner",
    );
    expect(router.push).not.toHaveBeenCalled();

    vi.clearAllMocks();
    const current = bannerRecord("current", 0);
    api.remove.mockRejectedValueOnce(new Error("delete failed"));
    renderEditForm(current, [current]);
    fireEvent.click(screen.getByRole("button", { name: "Excluir banner" }));

    await waitFor(() =>
      expect(toast.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível excluir o banner",
      ),
    );
    expect(router.push).not.toHaveBeenCalled();
  });
});
