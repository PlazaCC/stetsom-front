import type { PropsWithChildren, ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn(),
  registerHeaderToolbar: vi.fn(),
  refetch: vi.fn(),
  role: "ADMIN",
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: mocks.useQuery }));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { role: mocks.role } }),
  useGetApiPagesSlugCms: (slug: string) => ({
    data: { id: `${slug}-id`, slug, title: { pt: slug } },
  }),
  useGetApiLegalPages: () => ({
    data: [
      {
        id: "legal-1",
        kind: "PAGE",
        title: { pt: "Política de privacidade" },
        published: true,
      },
      {
        id: "legal-draft",
        kind: "PAGE",
        title: { pt: "Rascunho legal" },
        published: false,
      },
      {
        id: "legal-link",
        kind: "LINK",
        title: { pt: "Link externo" },
        published: true,
      },
    ],
  }),
  useGetApiProductsAdmin: () => ({
    data: {
      items: [
        {
          id: "product-1",
          name: "Amplificador",
          sku: null,
          category: "Áudio",
          thumbnail_url: null,
          category_id: "category-1",
          slug: "amplificador",
          languages: ["pt"],
          status: "PUBLISHED",
          is_discontinued: false,
          is_export: false,
          updated_at: "2026-01-01T00:00:00.000Z",
        },
      ],
    },
  }),
  useGetApiLibrary: () => ({
    data: {
      items: [
        {
          id: "material-1",
          filename: "Manual do produto.pdf",
          type: "PDF",
          tags: [],
          redirect_paths: [],
          current_version_id: "version-1",
          versions: [],
          created_at: "2026-01-01T00:00:00.000Z",
          created_by: "admin-1",
        },
      ],
    },
  }),
}));
vi.mock("@/app/admin/_components/admin-route-meta", () => ({
  useRegisterHeaderToolbar: mocks.registerHeaderToolbar,
}));
vi.mock("@/app/admin/_components/crud/admin-page-layout", () => ({
  AdminPageLayout: ({
    children,
    footer,
  }: PropsWithChildren<{ footer?: ReactNode }>) => (
    <div>
      {mocks.registerHeaderToolbar.mock.calls.at(-1)?.[0] as ReactNode}
      {children}
      {footer}
    </div>
  ),
}));
vi.mock("@/app/admin/_components/crud/editor-footer", () => ({
  EditorFooter: ({
    onPrimary,
    primaryLabel,
  }: {
    onPrimary: () => void;
    primaryLabel: string;
  }) => (
    <button type="button" onClick={onPrimary}>
      {primaryLabel}
    </button>
  ),
}));

import AnalyticsPage from "./page";

function renderAnalyticsPage() {
  return render(<AnalyticsPage />);
}

const emptyTotals = {
  pageViews: 18,
  productViews: 7,
  materialDownloads: 2,
  searches: 5,
  searchesWithoutResults: 1,
  serviceSearches: 1,
  serviceSearchesWithoutResults: 0,
  formSubmissions: 1,
  contentClicks: 3,
};
const sampleSummary = {
  from: "2026-11-05T00:00:00.000Z",
  to: "2026-12-05T00:00:00.000Z",
  collectedSince: "2026-01-01T00:00:00.000Z",
  availableFrom: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-12-05T12:00:00.000Z",
  truncated: false,
  totals: emptyTotals,
  previousTotals: { ...emptyTotals, pageViews: 12 },
  daily: [{ date: "2026-12-05", ...emptyTotals }],
  topPages: [{ contentId: "cms-page:home", label: "Home", count: 18 }],
  topProducts: [{ contentId: "product-1", label: "Amplificador", count: 7 }],
  topMaterials: [
    { contentId: "manual-1", label: "Manual do produto", count: 2 },
  ],
};

describe("Analytics admin page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.role = "ADMIN";
    mocks.useQuery.mockReturnValue({
      data: sampleSummary,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: mocks.refetch,
    });
    window.history.replaceState({}, "", "/admin/analytics");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("includes the current UTC day in the default summary", async () => {
    vi.setSystemTime(new Date("2026-12-08T01:00:00.000Z"));
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleSummary,
    });
    vi.stubGlobal("fetch", fetchMock);

    renderAnalyticsPage();

    expect(
      screen.getByRole("button", { name: /Data final: 8 de dez/ }),
    ).toBeInTheDocument();
    const queryFn = mocks.useQuery.mock.calls.at(-1)?.[0]
      .queryFn as () => Promise<unknown>;
    await queryFn();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/bff/analytics/summary?from=2026-11-09T00%3A00%3A00.000Z&to=2026-12-09T00%3A00%3A00.000Z",
    );
  });

  it("shows aggregated indicators, a bounded trend table, rankings and collection coverage", async () => {
    renderAnalyticsPage();
    expect(
      screen.getAllByText("Visualizações de páginas").length,
    ).toBeGreaterThan(1);
    expect(screen.getByText("Buscas sem resultados")).toBeInTheDocument();
    expect(screen.getByText("Tendência no período")).toBeInTheDocument();
    expect(screen.getByText(/Escala vertical:/)).toBeInTheDocument();
    const dailyData = screen.getByRole("region", { name: /Dados diários/ });
    expect(dailyData).toHaveClass(
      "max-h-[min(28rem,40dvh)]",
      "overflow-auto",
      "overscroll-contain",
    );
    expect(dailyData.querySelector("thead")).toHaveClass("sticky", "top-0");
    expect(
      screen.getByRole("group", { name: /por dia no período selecionado/ }),
    ).toBeInTheDocument();
    const chartMarkers = screen.getAllByRole("button", {
      name: /Visualizações de páginas:/,
    });
    expect(chartMarkers.length).toBeGreaterThan(0);
    expect(chartMarkers[0]?.querySelector("span")).toHaveClass(
      "aspect-square",
      "h-2.5",
      "w-2.5",
      "rounded-full",
    );
    const point = screen.getByRole("button", {
      name: /05\/12\/2026 · Visualizações de páginas: 18/,
    });
    expect(point).toHaveAttribute("title", point.getAttribute("aria-label"));
    expect(point.querySelector('[role="tooltip"]')).toHaveTextContent(
      "05/12/2026",
    );
    expect(point.querySelector('[role="tooltip"]')).toHaveTextContent(
      "Visualizações de páginas: 18",
    );
    expect(point.querySelector('[role="tooltip"]')).toHaveClass(
      "group-hover/point:flex",
      "group-focus-visible/point:flex",
    );
    expect(screen.getByText("Páginas mais acessadas")).toBeInTheDocument();
    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.getByText("Amplificador")).toBeInTheDocument();
    expect(screen.getByText("Manual do produto")).toBeInTheDocument();
    expect(screen.queryByText("cms-page:home")).not.toBeInTheDocument();
    expect(
      screen.getByText(/Coleta iniciada em 01\/01\/2026/),
    ).toBeInTheDocument();
    expect(mocks.registerHeaderToolbar).toHaveBeenCalled();
  });

  it("keeps period and locale filters in the page header", () => {
    renderAnalyticsPage();
    expect(
      screen.getByRole("button", { name: /Data inicial:/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Data final:/ }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Idioma"), {
      target: { value: "en" },
    });
    expect(screen.getByLabelText("Idioma")).toHaveValue("en");
    const toolbar = mocks.registerHeaderToolbar.mock.calls.at(-1)?.[0] as {
      props: { className: string };
    };
    expect(toolbar.props.className).toContain("bg-card");
  });

  it.each([
    [
      "2026-12-07",
      "Sem dados no período selecionado. Dados disponíveis a partir de 08/12/2026.",
    ],
    [
      "2026-12-08",
      "Cobertura parcial do período. Dados disponíveis desde 08/12/2026.",
    ],
  ])("explains coverage inline for a period ending on %s", (to, message) => {
    mocks.useQuery.mockReturnValue({
      data: {
        ...sampleSummary,
        collectedSince: "2026-12-08T21:00:00.000Z",
        availableFrom: "2026-12-08T00:00:00.000Z",
        truncated: true,
      },
    });
    window.history.replaceState(
      {},
      "",
      `/admin/analytics?from=2026-12-01&to=${to}`,
    );

    renderAnalyticsPage();

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(
      screen.queryByText(/O período começa antes/),
    ).not.toBeInTheDocument();
  });

  it("requests metrics using the selected date range and locale", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleSummary,
    });
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState(
      {},
      "",
      "/admin/analytics?from=2026-11-01&to=2026-11-30",
    );
    renderAnalyticsPage();
    fireEvent.change(screen.getByLabelText("Idioma"), {
      target: { value: "en" },
    });

    const queryFn = mocks.useQuery.mock.calls.at(-1)?.[0]
      .queryFn as () => Promise<unknown>;
    await queryFn();

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(
        /analytics\/summary\?.*from=2026-11-01T00%3A00%3A00.000Z.*to=2026-12-01T00%3A00%3A00.000Z.*locale=en/,
      ),
    );
  });

  it("restores a product content filter from the URL and uses it for the report", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleSummary,
    });
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState(
      {},
      "",
      "/admin/analytics?from=2026-11-01&to=2026-11-30&context=product&contentId=product-1&contentName=Amplificador",
    );

    renderAnalyticsPage();
    const queryFn = mocks.useQuery.mock.calls.at(-1)?.[0]
      .queryFn as () => Promise<unknown>;
    await queryFn();

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(
        /analytics\/summary\?.*from=2026-11-01T00%3A00%3A00.000Z.*to=2026-12-01T00%3A00%3A00.000Z.*contentType=product.*contentId=product-1/,
      ),
    );
  });

  it("opens the selected content report from a ranking", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleSummary,
    });
    vi.stubGlobal("fetch", fetchMock);
    renderAnalyticsPage();

    fireEvent.click(
      screen.getByRole("button", { name: "Ver métricas de Home" }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("Contexto do relatório")).toHaveValue(
        "page",
      ),
    );
    const queryFn = mocks.useQuery.mock.calls.at(-1)?.[0]
      .queryFn as () => Promise<unknown>;
    await queryFn();

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(
        /analytics\/summary\?.*contentType=page.*contentId=cms-page%3Ahome/,
      ),
    );
  });

  it("includes only published legal pages in the page filter", async () => {
    window.history.replaceState({}, "", "/admin/analytics?context=page");
    renderAnalyticsPage();

    fireEvent.keyDown(screen.getByLabelText("Páginas"), { key: "ArrowDown" });
    expect(
      await screen.findByText("Política de privacidade"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Rascunho legal")).not.toBeInTheDocument();
    expect(screen.queryByText("Link externo")).not.toBeInTheDocument();
  });

  it("lets admins export the selected aggregated CSV", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        csv: "data,metric\n2026-01-01,page_view",
        filename: "analytics.csv",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:analytics");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    window.history.replaceState(
      {},
      "",
      "/admin/analytics?from=2026-11-30&to=2026-11-30&locale=en",
    );
    renderAnalyticsPage();
    fireEvent.click(screen.getByRole("button", { name: "Exportar CSV" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "exportação foi registrada",
      ),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/bff/analytics/export",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          from: "2026-11-30T00:00:00.000Z",
          to: "2026-12-01T00:00:00.000Z",
          locale: "en",
        }),
      }),
    );
  });

  it("shows the server error when a CSV export is rejected", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: { message: "Período indisponível." } }),
    });
    vi.stubGlobal("fetch", fetchMock);
    renderAnalyticsPage();

    fireEvent.click(screen.getByRole("button", { name: "Exportar CSV" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Período indisponível.",
    );
  });

  it("does not show the export action to editors", () => {
    mocks.role = "EDITOR";
    renderAnalyticsPage();
    expect(
      screen.queryByRole("button", { name: "Exportar CSV" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByText("Visualizações de páginas").length,
    ).toBeGreaterThan(1);
  });
});
