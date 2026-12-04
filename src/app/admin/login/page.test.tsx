import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
}));

import AdminLoginPage from "./page";

describe("AdminLoginPage", () => {
  beforeEach(() => {
    router.push.mockReset();
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts credentials and returns to a safe requested admin page", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true } as Response);
    window.history.replaceState(
      {},
      "",
      "/admin/login?redirect=%2Fadmin%2Fprodutos%2Fp-1",
    );
    render(<AdminLoginPage />);
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "admin@stetsom.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "segredo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Avançar" }));
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "admin@stetsom.com",
          password: "segredo",
        }),
      }),
    );
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/admin/produtos/p-1"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");
  });

  it.each(["https://evil.test", "/admin/login?redirect=%2Fadmin", "/publico"])(
    "does not honor unsafe login redirect %s",
    async (redirect) => {
      vi.mocked(fetch).mockResolvedValue({ ok: true } as Response);
      window.history.replaceState(
        {},
        "",
        `/admin/login?redirect=${encodeURIComponent(redirect)}`,
      );
      render(<AdminLoginPage />);
      fireEvent.change(screen.getByLabelText("E-mail"), {
        target: { value: "admin@example.com" },
      });
      fireEvent.change(screen.getByLabelText("Senha"), {
        target: { value: "senha" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Avançar" }));
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/admin"));
    },
  );

  it("shows API and network errors and allows retry after failure", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: { message: "Acesso negado" } }),
    } as Response);
    render(<AdminLoginPage />);
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "admin@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "senha" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Avançar" }));
    expect(await screen.findByText("Acesso negado")).toBeInTheDocument();
    vi.mocked(fetch).mockRejectedValueOnce("offline");
    fireEvent.click(screen.getByRole("button", { name: "Avançar" }));
    expect(await screen.findByText("Erro ao autenticar.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});
