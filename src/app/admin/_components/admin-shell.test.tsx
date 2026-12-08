import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ pathname: "/admin/produtos" }));
vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }));
vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));
vi.mock("./admin-sidebar", () => ({
  AdminSidebar: ({ open, onClose }: { open: boolean; onClose: () => void }) => (
    <aside data-testid="sidebar" data-open={String(open)}>
      <button type="button" onClick={onClose}>
        Fechar menu
      </button>
    </aside>
  ),
}));
vi.mock("./admin-topbar", () => ({
  AdminTopbar: ({ onMenuClick }: { onMenuClick: () => void }) => (
    <button type="button" onClick={onMenuClick}>
      Abrir menu
    </button>
  ),
}));
vi.mock("./admin-shell-header", () => ({
  AdminShellHeader: () => <h1>Área administrativa</h1>,
}));
vi.mock("./admin-route-meta", () => ({
  AdminRouteMetaProvider: ({ children }: React.PropsWithChildren) => (
    <>{children}</>
  ),
}));
vi.mock("./nav-progress-bar", () => ({ NavProgressBar: () => null }));
vi.mock("./session-expired-dialog", () => ({
  SessionExpiredDialog: () => null,
}));
vi.mock("./session-expiry-warning", () => ({
  SessionExpiryWarning: () => <p>Aviso de sessão</p>,
}));

import { AdminShell } from "./admin-shell";

beforeEach(() => {
  state.pathname = "/admin/produtos";
});

describe("AdminShell", () => {
  it("keeps the login screen outside the admin navigation shell", () => {
    state.pathname = "/admin/login";
    const { container } = render(
      <AdminShell>
        <p>Formulário de login</p>
      </AdminShell>,
    );

    expect(screen.getByText("Formulário de login")).toBeInTheDocument();
    expect(container.querySelector("main")).toBeNull();
    expect(screen.queryByTestId("sidebar")).not.toBeInTheDocument();
  });

  it("opens the sidebar from the top bar and closes it after route navigation", async () => {
    const { rerender } = render(
      <AdminShell>
        <p>Lista de produtos</p>
      </AdminShell>,
    );

    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { name: "Área administrativa" }),
    );
    expect(screen.getByTestId("sidebar")).toHaveAttribute("data-open", "false");
    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    expect(screen.getByTestId("sidebar")).toHaveAttribute("data-open", "true");

    state.pathname = "/admin/categorias";
    rerender(
      <AdminShell>
        <p>Lista de categorias</p>
      </AdminShell>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("sidebar")).toHaveAttribute(
        "data-open",
        "false",
      ),
    );
  });

  it("constrains the shell to the viewport so pages keep one main scroll area", () => {
    const { rerender } = render(
      <AdminShell>
        <p>Analytics</p>
      </AdminShell>,
    );

    expect(screen.getByRole("main")).toHaveClass("overflow-hidden");
    expect(screen.getByRole("main").parentElement).toHaveClass(
      "min-h-0",
      "min-w-0",
      "flex-1",
      "flex-col",
      "overflow-hidden",
    );
    expect(screen.getByRole("main").parentElement?.parentElement).toHaveClass(
      "h-full",
      "min-h-0",
      "min-w-0",
      "overflow-hidden",
    );

    state.pathname = "/admin";
    rerender(
      <AdminShell>
        <p>Dashboard</p>
      </AdminShell>,
    );

    expect(screen.getByRole("main")).toHaveClass("overflow-hidden");
    expect(screen.getByRole("main").parentElement).toHaveClass(
      "min-h-0",
      "min-w-0",
      "flex-1",
      "flex-col",
      "overflow-hidden",
    );
    expect(screen.getByRole("main").parentElement?.parentElement).toHaveClass(
      "h-full",
      "min-h-0",
      "min-w-0",
      "overflow-hidden",
    );
  });
});
