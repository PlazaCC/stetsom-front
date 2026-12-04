import React from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  result: { isLoading: false, isError: false, data: undefined as unknown },
}));
vi.mock("@/api/stetsom", () => ({ useGetApiDashboard: () => mocks.result }));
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
    {
      id: "products",
      label: "Produtos",
      value: 12,
      sub: "Ativos",
      thumbnail_url: "/metric.webp",
    },
    { id: "users", label: "Usuários", value: 3 },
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
  scheduleItems: [
    {
      id: "schedule-1",
      date: "2026-12-10T12:00:00.000Z",
      label: "Publicar campanha",
    },
  ],
};

describe("AdminHome", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-03T12:00:00.000Z"));
    mocks.result = { isLoading: false, isError: false, data };
  });
  afterEach(() => vi.useRealTimers());

  it("shows loading and error feedback", () => {
    mocks.result = { isLoading: true, isError: false, data: undefined };
    const { rerender } = render(<AdminHome />);
    expect(screen.getByText("Carregando dashboard...")).toBeInTheDocument();
    mocks.result = { isLoading: false, isError: true, data: undefined };
    rerender(<AdminHome />);
    expect(
      screen.getByText("Não foi possível carregar o dashboard."),
    ).toBeInTheDocument();
  });

  it("renders metrics, relative activities, quick actions and publication schedule", () => {
    render(<AdminHome />);
    expect(screen.getByRole("heading", { name: "Painel" })).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Produtos")).toBeInTheDocument();
    expect(screen.getByText("há 20s")).toBeInTheDocument();
    expect(screen.getByText("há 10min")).toBeInTheDocument();
    expect(screen.getByText("há 4h")).toBeInTheDocument();
    expect(screen.getByText("há 2d")).toBeInTheDocument();
    expect(screen.getByText(/20 de nov/)).toBeInTheDocument();
    expect(screen.getAllByText("agora")).toHaveLength(2);
    expect(
      screen.getByRole("link", { name: "Abrir biblioteca" }),
    ).toHaveAttribute("href", "/admin/biblioteca");
    expect(screen.getByRole("link", { name: "Outra ação" })).toHaveAttribute(
      "href",
      "/admin/outro",
    );
    expect(
      screen.getByRole("link", { name: /Ver todas as atividades/ }),
    ).toHaveAttribute("href", "/admin/historico");
    expect(screen.getByText("Publicar campanha")).toBeInTheDocument();
  });

  it("renders empty activity guidance and omits empty schedule sections", () => {
    mocks.result.data = { ...data, recentActivities: [], scheduleItems: [] };
    render(<AdminHome />);
    expect(
      screen.getByText("Nenhuma atividade registrada."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("As ações dos usuários no CMS aparecerão aqui."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Programação" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Ver todas as atividades/ }),
    ).not.toBeInTheDocument();
  });
});
