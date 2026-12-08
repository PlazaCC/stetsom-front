import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  pathname: "/admin/produtos",
  role: "ADMIN",
}));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useRouter: () => router,
}));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    ...props
  }: React.PropsWithChildren<{
    href: string;
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  }>) => (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
      {...props}
    >
      {children}
    </a>
  ),
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { role: state.role } }),
}));

import { AdminSidebar } from "./admin-sidebar";

describe("AdminSidebar", () => {
  beforeEach(() => {
    state.pathname = "/admin/produtos";
    state.role = "ADMIN";
    router.push.mockReset();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  });

  it("opens the active catalog group and marks the matching route", () => {
    render(<AdminSidebar />);
    expect(screen.getByRole("button", { name: "Catálogo" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("link", { name: "Produtos" })).toHaveClass(
      "bg-cms-primary-subtle",
    );
    fireEvent.click(screen.getByRole("button", { name: "Catálogo" }));
    expect(
      screen.queryByRole("link", { name: "Produtos" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Catálogo" }));
    expect(screen.getByRole("link", { name: "Categorias" })).toHaveAttribute(
      "href",
      "/admin/categorias",
    );
  });

  it("hides admin-only routes from editors using the API role", () => {
    state.role = "EDITOR";
    render(<AdminSidebar />);

    expect(screen.getByRole("link", { name: "Analytics" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Páginas legais" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Saúde do sistema" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Usuários" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Parceiros" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Integrações de Analytics" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Privacidade e cookies" }),
    ).not.toBeInTheDocument();
  });

  it("closes mobile navigation from the scrim and links and logs out", async () => {
    const onClose = vi.fn();
    render(<AdminSidebar open onClose={onClose} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Fechar menu" })[0]!);
    expect(onClose).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("link", { name: "Biblioteca" }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("link", { name: "Abrir site" })).toHaveAttribute(
      "target",
      "_blank",
    );
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith("/api/auth/logout", {
        method: "POST",
      }),
    );
    expect(router.push).toHaveBeenCalledWith("/admin/login");
  });
});
