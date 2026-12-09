import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { AdminRouteLoading } from "./admin-route-loading";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

describe("AdminRouteLoading", () => {
  it.each(["/admin/produtos/novo", "/admin/produtos/123"])(
    "shows the product wizard for %s",
    (pathname) => {
      vi.mocked(usePathname).mockReturnValue(pathname);
      render(<AdminRouteLoading />);
      expect(
        screen.getByRole("status", { name: "Carregando editor do produto" }),
      ).toBeInTheDocument();
    },
  );

  it.each([
    "/admin/categorias/123",
    "/admin/categorias/123/templates/456",
    "/admin/linhas/123",
  ])("shows the editor for %s", (pathname) => {
    vi.mocked(usePathname).mockReturnValue(pathname);
    render(<AdminRouteLoading />);
    expect(
      screen.getByRole("status", { name: "Carregando formulário" }),
    ).toBeInTheDocument();
  });

  it("preserves the page editor preview and section panel while loading", () => {
    vi.mocked(usePathname).mockReturnValue("/admin/paginas/home");
    render(<AdminRouteLoading />);
    expect(
      screen.getByRole("status", { name: "Carregando editor da página" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("complementary")).toBeInTheDocument();
  });

  it("keeps a single main element while the dashboard loads", () => {
    vi.mocked(usePathname).mockReturnValue("/admin");
    const { container } = render(
      <main>
        <AdminRouteLoading />
      </main>,
    );

    expect(
      screen.getByRole("status", { name: "Carregando painel" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("main")).toHaveLength(1);
  });

  it("keeps the table skeleton for the catalog list", () => {
    vi.mocked(usePathname).mockReturnValue("/admin/produtos");
    render(<AdminRouteLoading />);
    expect(
      screen.getByRole("status", { name: "Carregando página" }),
    ).toBeInTheDocument();
  });
});
