import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  result: {
    data: { items: [] as never[], total: 0 },
    isLoading: false,
    isError: false,
  },
  params: [] as unknown[],
  invalidate: vi.fn(),
  reposition: vi.fn(),
  update: vi.fn(),
  apiError: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
  getGetApiBannersQueryKey: () => ["banners"],
  patchApiBannersId: mocks.update,
  patchApiBannersIdPosition: mocks.reposition,
  useGetApiBanners: (params: unknown) => {
    mocks.params.push(params);
    return mocks.result;
  },
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
  useMutation: (options: {
    mutationFn: (value: never) => unknown;
    onSuccess?: () => unknown;
    onError?: (error: Error) => unknown;
  }) => ({
    isPending: false,
    mutate: (value: unknown) => {
      void Promise.resolve(options.mutationFn(value as never))
        .then(() => options.onSuccess?.())
        .catch((error) => options.onError?.(error as Error));
    },
    mutateAsync: async (value: unknown) => {
      try {
        const result = await options.mutationFn(value as never);
        await options.onSuccess?.();
        return result;
      } catch (error) {
        options.onError?.(error as Error);
        throw error;
      }
    },
  }),
}));
vi.mock("@/hooks/use-admin-toast", () => ({
  useAdminToast: () => ({ apiError: mocks.apiError }),
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({ children }: React.PropsWithChildren) => (
    <main>{children}</main>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-action-bar", () => ({
  AdminActionBar: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-data-table", () => ({
  AdminDataTable: ({
    columns,
    data,
    toolbar,
    action,
    error,
    emptyTitle,
    emptyDescription,
    emptyAction,
    reorder,
  }: {
    columns: {
      key: string;
      render?: (row: never, index: number) => React.ReactNode;
    }[];
    data: never[];
    toolbar: React.ReactNode;
    action: React.ReactNode;
    error?: React.ReactNode;
    emptyTitle: string;
    emptyDescription: string;
    emptyAction?: React.ReactNode;
    reorder: {
      disabled: boolean;
      disabledReason: string;
      onMove: (args: { item: never; toIndex: number }) => Promise<void>;
    };
  }) => (
    <section>
      {action}
      {toolbar}
      {error}
      <h2>{emptyTitle}</h2>
      <p>{emptyDescription}</p>
      {emptyAction}
      {data.map((row, index) => (
        <article key={index}>
          {columns.map((column) => (
            <div key={column.key}>{column.render?.(row, index)}</div>
          ))}
        </article>
      ))}
      <span>{reorder.disabledReason}</span>
      <button
        disabled={reorder.disabled}
        onClick={() => void reorder.onMove({ item: data[0]!, toIndex: 2 })}
      >
        Mover banner
      </button>
    </section>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-status-toggle", () => ({
  AdminStatusToggle: ({ onToggle }: { onToggle: () => void }) => (
    <button onClick={onToggle}>Alternar status</button>
  ),
}));
vi.mock("@/app/admin/_components/crud/status-badge", () => ({
  StatusBadge: ({
    status,
    label,
    tooltip,
    className,
  }: {
    status: string;
    label?: string;
    tooltip?: string;
    className?: string;
  }) => (
    <span title={tooltip} className={className}>
      {label ??
        (status === "SCHEDULED"
          ? "Agendado"
          : status === "ACTIVE"
            ? "Visível"
            : status === "INACTIVE"
              ? "Inativo"
              : status)}
    </span>
  ),
}));
vi.mock("@/app/admin/_components/crud/admin-row-actions", () => ({
  AdminRowActions: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  AdminRowAction: ({
    children,
    href,
  }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href}>{children}</a>
  ),
}));

import { BannersContent } from "./banners-content";

const activeBanner = {
  id: "banner-1",
  name: "Campanha",
  status: "ACTIVE",
  available_locales: ["pt-BR", "en"],
  scheduled_at: undefined,
  desktop_image_url: "/banner.webp",
  link_url: "/ofertas",
};

describe("BannersContent", () => {
  beforeEach(() => {
    mocks.result = {
      data: { items: [activeBanner] as never[], total: 1 },
      isLoading: false,
      isError: false,
    };
    mocks.params = [];
    mocks.params = [];
    mocks.invalidate.mockReset();
    mocks.reposition.mockReset().mockResolvedValue({});
    mocks.update.mockReset().mockResolvedValue({});
    mocks.apiError.mockReset();
  });

  it("filters by locale and status and clears reorder while filters are active", () => {
    render(<BannersContent />);
    expect(
      screen.getByRole("img", { name: "Idiomas: Português, Inglês" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Visível")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/painel-web/banners/banner-1",
    );
    fireEvent.change(screen.getByRole("combobox", { name: "Idioma" }), {
      target: { value: "en" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Status" }), {
      target: { value: "ACTIVE" },
    });
    expect(mocks.params.at(-1)).toMatchObject({
      locale: "en",
      status: "ACTIVE",
    });
    expect(screen.getByRole("button", { name: "Mover banner" })).toBeDisabled();
    expect(
      screen.getByText("Limpe os filtros para reordenar os banners."),
    ).toBeInTheDocument();
  });

  it("shows the future start date in the scheduled badge tooltip", () => {
    mocks.result = {
      data: {
        items: [
          {
            ...activeBanner,
            status: "SCHEDULED",
            scheduled_at: "2027-01-02T15:30:00.000Z",
          },
        ] as never[],
        total: 1,
      },
      isLoading: false,
      isError: false,
    };
    render(<BannersContent />);

    const badge = screen
      .getAllByText("Agendado")
      .find((element) => element.tagName === "SPAN");
    expect(badge).toHaveAttribute(
      "title",
      expect.stringContaining("Agendado para"),
    );
  });

  it("warns in yellow when a scheduled banner has no valid start date", () => {
    mocks.result = {
      data: {
        items: [{ ...activeBanner, status: "SCHEDULED" }] as never[],
        total: 1,
      },
      isLoading: false,
      isError: false,
    };
    render(<BannersContent />);

    const badge = screen
      .getAllByText("Agendado")
      .find((element) => element.tagName === "SPAN");
    expect(badge).toHaveClass("bg-amber-100");
    expect(badge).toHaveAttribute(
      "title",
      expect.stringContaining("sem data válida"),
    );
  });

  it("searches banner names and clears the search from its filter chip", async () => {
    render(<BannersContent />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Procurar" }), {
      target: { value: "  STM0803  " },
    });

    await waitFor(() =>
      expect(mocks.params.at(-1)).toMatchObject({ q: "STM0803" }),
    );
    expect(
      screen.getByRole("button", { name: "Remover filtro Busca: STM0803" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mover banner" })).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: "Remover filtro Busca: STM0803" }),
    );
    await waitFor(() =>
      expect(mocks.params.at(-1)).toMatchObject({ q: undefined }),
    );
  });

  it("toggles status and reorders unfiltered banners with query invalidation", async () => {
    render(<BannersContent />);
    fireEvent.click(screen.getByRole("button", { name: "Alternar status" }));
    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("banner-1", {
        status: "INACTIVE",
      }),
    );
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["banners"] });
    fireEvent.click(screen.getByRole("button", { name: "Mover banner" }));
    await waitFor(() =>
      expect(mocks.reposition).toHaveBeenCalledWith("banner-1", {
        position: 2,
      }),
    );
  });

  it("reports API errors when changing banner status fails", async () => {
    mocks.update.mockRejectedValueOnce(new Error("offline"));
    render(<BannersContent />);
    fireEvent.click(screen.getByRole("button", { name: "Alternar status" }));

    await waitFor(() =>
      expect(mocks.apiError).toHaveBeenCalledWith(
        expect.any(Error),
        "Não foi possível alterar o status do banner",
      ),
    );
  });

  it("explains empty, filtered-empty, and failed load states", () => {
    mocks.result = {
      data: { items: [], total: 0 },
      isLoading: false,
      isError: false,
    };
    const { rerender } = render(<BannersContent />);
    expect(screen.getByText("Nenhum banner cadastrado")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Novo banner" })).toHaveLength(
      1,
    );
    expect(screen.getByRole("link", { name: "Novo banner" })).toHaveAttribute(
      "href",
      "/painel-web/banners/novo",
    );
    fireEvent.change(screen.getByRole("combobox", { name: "Idioma" }), {
      target: { value: "es" },
    });
    expect(screen.getByText("Nenhum banner encontrado")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Novo banner" })).toHaveLength(
      1,
    );
    mocks.result = {
      data: { items: [], total: 0 },
      isLoading: false,
      isError: true,
    };
    rerender(<BannersContent />);
    expect(
      screen.getByText("Não foi possível carregar os banners."),
    ).toBeInTheDocument();
  });
});
