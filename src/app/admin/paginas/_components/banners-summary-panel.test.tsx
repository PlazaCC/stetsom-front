import { render, screen } from "@testing-library/react";
import type { Banner } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
}));

import { BannersSummaryPanel } from "./banners-summary-panel";

const banner = (overrides: Partial<Banner> = {}) =>
  ({
    id: "banner-1",
    name: "Campanha",
    title: { pt: "<p>Som &amp; potência</p>" },
    status: "ACTIVE",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  }) as Banner;

describe("BannersSummaryPanel", () => {
  it("summarizes current statuses, cleans rich titles, and links to management", () => {
    render(
      <BannersSummaryPanel
        banners={[
          banner(),
          banner({ id: "scheduled", status: "SCHEDULED" }),
          banner({ id: "inactive", status: "INACTIVE" }),
        ]}
      />,
    );
    expect(screen.getByText("1 ativos")).toBeInTheDocument();
    expect(screen.getByText("1 agendados")).toBeInTheDocument();
    expect(screen.getByText("1 inativos")).toBeInTheDocument();
    expect(screen.getAllByText("Som & potência")).toHaveLength(3);
    expect(
      screen.getByRole("link", { name: "Gerenciar banners" }),
    ).toHaveAttribute("href", "/painel-web/banners");
  });

  it("exposes loading, failure, and empty states with an actionable create link", () => {
    const { rerender } = render(<BannersSummaryPanel banners={[]} isLoading />);
    expect(
      screen.getByRole("status", { name: "Carregando banners" }),
    ).toBeInTheDocument();
    rerender(<BannersSummaryPanel banners={[]} isError />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os banners",
    );
    rerender(<BannersSummaryPanel banners={[]} />);
    expect(screen.getByText("Nenhum banner cadastrado")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Criar banner" })).toHaveAttribute(
      "href",
      "/painel-web/banners/novo",
    );
  });
});
