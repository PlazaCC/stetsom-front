import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  result: { isLoading: false, isError: false, data: undefined as unknown },
  analytics: { isLoading: false, isError: false, data: undefined as unknown },
  banners: { isLoading: false, isError: false, data: undefined as unknown },
  scheduledBanners: {
    isLoading: false,
    isError: false,
    data: undefined as unknown,
  },
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({
    data: { role: "SUPER_ADMIN", time_zone: "America/Sao_Paulo" },
  }),
  useGetApiDashboard: () => mocks.result,
  useGetApiAnalyticsSummary: () => mocks.analytics,
  useGetApiBannersActive: () => mocks.banners,
  useGetApiBanners: () => mocks.scheduledBanners,
  useGetApiProductsAdmin: () => ({
    data: { items: [] },
    isLoading: false,
    isError: false,
  }),
  useGetApiConfig: () => ({
    data: { company_name: "Stetsom", company_email: "contato@stetsom.com.br" },
    isLoading: false,
    isError: false,
  }),
  useGetApiCategoriesAdmin: () => ({
    data: [{ id: "category-1" }],
    isLoading: false,
    isError: false,
  }),
  getGetApiProductsAdminIdQueryOptions: (id: string) => ({
    queryKey: ["scheduled-product", id],
    queryFn: async () => ({ product: { launch_date: null } }),
  }),
}));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/app/admin/_components/crud/status-badge", () => ({
  StatusBadge: ({ status }: { status: string }) => <span>{status}</span>,
}));

import AdminHome from "./page";

const data = {
  title: "Painel",
  subtitle: "Visão geral",
  metrics: [
    { id: "active_products", label: "Ativos", value: 12 },
    { id: "discontinued_products", label: "Descontinuados", value: 2 },
    { id: "unread_messages", label: "Mensagens não lidas", value: 3 },
    { id: "read_messages", label: "Mensagens lidas", value: 6 },
  ],
  recentActivities: [
    {
      id: "activity-now",
      title: "Criou produto",
      description: "Descrição",
      timestamp: "2026-12-03T12:00:00.000Z",
      user_name: "Ana",
      action: "CREATE",
    },
    {
      id: "activity-seconds",
      title: "Atualizou banner",
      description: "Descrição",
      timestamp: "2026-12-03T11:59:40.000Z",
      user_name: "Bruno",
      action: "UNKNOWN",
    },
    {
      id: "activity-minutes",
      title: "Editou página",
      description: "Descrição",
      timestamp: "2026-12-03T11:50:00.000Z",
      user_name: null,
      action: "UPDATE",
    },
    {
      id: "activity-hours",
      title: "Publicou conteúdo",
      description: "Descrição",
      timestamp: "2026-12-03T08:00:00.000Z",
      user_name: "Carla",
      action: "PUBLISH",
    },
    {
      id: "activity-days",
      title: "Removeu asset",
      description: "Descrição",
      timestamp: "2026-12-01T12:00:00.000Z",
      user_name: "Davi",
      action: "DELETE",
    },
    {
      id: "activity-old",
      title: "Entrou no CMS",
      description: "Descrição",
      timestamp: "2026-11-20T12:00:00.000Z",
      user_name: "Eva",
      action: "LOGIN",
    },
    {
      id: "activity-future",
      title: "Agendou campanha",
      description: "Descrição",
      timestamp: "2026-12-04T12:00:00.000Z",
      user_name: "Fábio",
      action: "LOGOUT",
    },
  ],
  quickActions: [
    {
      id: "library",
      href: "/admin/biblioteca",
      label: "Abrir biblioteca",
      icon: "image",
    },
    { id: "other", href: "/admin/outro", label: "Outra ação", icon: "unknown" },
  ],
};

describe("AdminHome", () => {
  function renderAdminHome() {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    return render(
      <QueryClientProvider client={client}>
        <AdminHome />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-03T12:00:00.000Z"));
    mocks.result = { isLoading: false, isError: false, data };
    mocks.analytics = {
      isLoading: false,
      isError: false,
      data: {
        totals: { pageViews: 20, productViews: 8 },
        daily: [
          {
            date: "2026-12-01",
            pageViews: 20,
            productViews: 8,
            materialDownloads: 0,
            searches: 0,
            searchesWithoutResults: 0,
            serviceSearches: 0,
            serviceSearchesWithoutResults: 0,
            formSubmissions: 0,
          },
        ],
      },
    };
    mocks.banners = {
      isLoading: false,
      isError: false,
      data: { items: [], total: 0 },
    };
    mocks.scheduledBanners = {
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "banner-scheduled",
            name: "Campanha de dezembro",
            status: "SCHEDULED",
            scheduled_at: "2026-12-04T12:00:00.000Z",
          },
        ],
        total: 1,
      },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ status: "ok", attentionCount: 0 }), {
            status: 200,
          }),
      ),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows loading and error feedback", () => {
    mocks.result = { isLoading: true, isError: false, data: undefined };
    const { rerender } = renderAdminHome();
    expect(
      screen.getByRole("status", { name: "Carregando painel" }),
    ).toBeInTheDocument();
    mocks.result = { isLoading: false, isError: true, data: undefined };
    rerender(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false, gcTime: 0 } },
          })
        }
      >
        <AdminHome />
      </QueryClientProvider>,
    );
    expect(
      screen.getByText("Não foi possível carregar o painel."),
    ).toBeInTheDocument();
  });

  it("renders the CMS summary, analytics, history and quick actions", () => {
    renderAdminHome();
    expect(screen.getByRole("heading", { name: "Painel" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Produtos" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ativos")).toBeInTheDocument();
    expect(screen.getByText("Descontinuados")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Banners rotativos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "E-mails" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Desempenho do site" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Histórico" }),
    ).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
    expect(screen.getByText("há 20s")).toBeInTheDocument();
    expect(screen.getByText("há 10min")).toBeInTheDocument();
    expect(screen.getByText("há 4h")).toBeInTheDocument();
    expect(screen.getByText("há 2d")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Programação" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Banner: Campanha de dezembro"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("agora")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Abrir biblioteca" }),
    ).toHaveAttribute("href", "/painel-web/biblioteca");
    expect(screen.getByRole("link", { name: "Outra ação" })).toHaveAttribute(
      "href",
      "/painel-web/outro",
    );
    expect(
      screen
        .getAllByRole("link")
        .some((link) => link.getAttribute("href") === "/painel-web/historico"),
    ).toBe(true);
    const aside = screen.getByRole("complementary");
    const scheduleHeading = screen.getByRole("heading", {
      name: "Programação",
    });
    expect(aside).toContainElement(scheduleHeading);
    expect(aside).toContainElement(
      screen.getByRole("heading", { name: "Ações rápidas" }),
    );
    expect(aside).not.toContainElement(
      screen.getByRole("heading", { name: "Histórico" }),
    );
  });

  it("renders empty activity and schedule guidance", () => {
    mocks.result.data = {
      ...data,
      recentActivities: [],
    };
    mocks.scheduledBanners = {
      isLoading: false,
      isError: false,
      data: { items: [], total: 0 },
    };
    renderAdminHome();
    expect(
      screen.getByText("As ações feitas no CMS aparecerão aqui."),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link")
        .some((link) => link.getAttribute("href") === "/painel-web/historico"),
    ).toBe(false);
    expect(screen.getByText("Nenhum item programado.")).toBeInTheDocument();
  });

  it("keeps analytics failures inside the analytics section", () => {
    mocks.analytics = { isLoading: false, isError: true, data: undefined };

    renderAdminHome();

    const analyticsSection = screen
      .getByRole("heading", { name: "Desempenho do site" })
      .closest("section");
    expect(analyticsSection).not.toBeNull();
    expect(
      screen.getByText("Métricas temporariamente indisponíveis."),
    ).toBeInTheDocument();
    expect(analyticsSection).toHaveTextContent(
      "Métricas temporariamente indisponíveis.",
    );
  });
});
