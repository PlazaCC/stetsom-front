import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ pathname: "/admin/produtos" }));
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

import { AdminSidebar } from "./admin-sidebar";

describe("AdminSidebar", () => {
  beforeEach(() => {
    state.pathname = "/admin/produtos";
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
