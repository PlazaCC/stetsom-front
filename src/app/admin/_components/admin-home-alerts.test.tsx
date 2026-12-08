import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ role: "EDITOR" }));

vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { role: mocks.role } }),
  useGetApiConfig: () => ({
    data: {
      company_name: "Stetsom",
      company_email: "contato@stetsom.com.br",
      social_links: [
        {
          id: "instagram",
          name: "Instagram",
          url: "https://instagram.com/stetsom",
          icon: "instagram",
        },
      ],
    },
    isLoading: false,
    isError: false,
  }),
  useGetApiCategoriesAdmin: () => ({
    data: [{ id: "category-1" }],
    isLoading: false,
    isError: false,
  }),
  useGetApiProductsAdmin: () => ({
    data: { total: 1 },
    isLoading: false,
    isError: false,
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

import { AdminHomeAlerts } from "./admin-home-alerts";

describe("admin home health access", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lets editors open the summary without requesting restricted details", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        checkedAt: "2026-12-08T12:00:00.000Z",
        status: "attention",
        checksCount: 9,
        attentionCount: 1,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <AdminHomeAlerts />
      </QueryClientProvider>,
    );

    const statusButton = await screen.findByRole("button", {
      name: "1 alerta",
    });
    fireEvent.click(statusButton);
    expect(
      await screen.findByRole("heading", { name: "Saúde do sistema" }),
    ).toBeInTheDocument();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith("/api/bff/health/summary");
    expect(fetchMock).not.toHaveBeenCalledWith(
      "/api/bff/health/details",
      expect.anything(),
    );
  });
});
