import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  pathname: "/painel-web/produtos",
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
    state.pathname = "/painel-web/produtos";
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
      "/painel-web/categorias",
    );
  });

  it("uses one sidebar group for partner destinations and keeps it open on editor routes", () => {
    state.pathname = "/painel-web/parceiros/assistencias/novo";
    render(<AdminSidebar />);

    expect(screen.getByRole("button", { name: "Parceiros" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(
      screen.getByRole("link", { name: "Assist. Técnicas" }),
    ).toHaveAttribute("href", "/painel-web/parceiros/assistencias");
    expect(
      screen.getByRole("link", { name: "Representantes" }),
    ).toHaveAttribute("href", "/painel-web/parceiros/representantes");
    expect(
      screen.queryByRole("link", { name: "Contatos" }),
    ).not.toBeInTheDocument();
  });

  it("closes the previous group when another opens and follows route navigation", () => {
    const { rerender } = render(<AdminSidebar />);
    fireEvent.click(screen.getByRole("button", { name: "Configurações" }));

    expect(
      screen.getByRole("button", { name: "Configurações" }),
    ).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Catálogo" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    state.pathname = "/painel-web/parceiros/representantes";
    rerender(<AdminSidebar />);
    expect(screen.getByRole("button", { name: "Parceiros" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Configurações" }),
    ).toHaveAttribute("aria-expanded", "false");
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
      screen.queryByRole("button", { name: "Parceiros" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Integrações de Analytics" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Privacidade e cookies" }),
    ).not.toBeInTheDocument();
  });

  it("places users before system health at the end of settings navigation", () => {
    state.role = "SUPER_ADMIN";
    state.pathname = "/painel-web/saude";
    render(<AdminSidebar />);

    const links = screen.getAllByRole("link");
    const userIndex = links.findIndex(
      (link) => link.textContent === "Usuários",
    );
    const healthIndex = links.findIndex(
      (link) => link.textContent === "Saúde do sistema",
    );

    expect(userIndex).toBeGreaterThan(-1);
    expect(healthIndex).toBeGreaterThan(userIndex);
    expect(links[healthIndex]).toHaveAttribute("href", "/painel-web/saude");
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
    expect(router.push).toHaveBeenCalledWith("/painel-web/login");
  });
});
