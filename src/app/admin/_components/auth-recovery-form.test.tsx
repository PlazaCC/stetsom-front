import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthRecoveryForm } from "./auth-recovery-form";

describe("AuthRecoveryForm", () => {
  beforeEach(() => vi.stubGlobal("fetch", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps password fields disabled before hydration and uses POST", () => {
    const document = new DOMParser().parseFromString(
      renderToString(<AuthRecoveryForm mode="reset" />),
      "text/html",
    );
    const form = document.querySelector("form");
    expect(form?.method).toBe("post");
    expect(form?.querySelector('[name="password"]:disabled')).not.toBeNull();
    expect(form?.querySelector('[name="confirm"]:disabled')).not.toBeNull();
    expect(form?.querySelector('[type="submit"]:disabled')).not.toBeNull();
  });

  it("shows one generic success after a password recovery request", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 202 } as Response);
    render(<AuthRecoveryForm mode="forgot" />);
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "editor@example.com" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    expect(
      await screen.findByText(
        "Se esse e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.",
      ),
    ).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      "/api/auth/forgot-password",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "editor@example.com" }),
      }),
    );
  });

  it("keeps the reset token in the fragment until the flow completes", async () => {
    window.history.replaceState(
      {},
      "",
      "/painel-web/redefinir-senha#token=fragment-token-value",
    );
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 400 } as Response);
    render(
      <StrictMode>
        <AuthRecoveryForm mode="reset" />
      </StrictMode>,
    );
    expect(window.location.hash).toBe("#token=fragment-token-value");

    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "a-new-secure-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirme a senha"), {
      target: { value: "a-new-secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        "/api/auth/reset-password",
        expect.objectContaining({
          body: JSON.stringify({
            token: "fragment-token-value",
            password: "a-new-secure-password",
          }),
        }),
      ),
    );
    expect(window.location.hash).toBe("#token=fragment-token-value");
  });

  it("does not send a password reset when confirmation differs", async () => {
    window.history.replaceState({}, "", "/painel-web/redefinir-senha");
    render(<AuthRecoveryForm mode="reset" />);
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "a-new-secure-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirme a senha"), {
      target: { value: "a-different-password" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    expect(
      await screen.findByText("As senhas não coincidem."),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows setup instructions until a code is available", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ available: true, codeReady: false }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ available: true, codeReady: true }),
      } as Response);
    render(<AuthRecoveryForm mode="setup" />);

    expect(await screen.findByText(/pnpm cms:setup:code/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Código de instalação")).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Verificar novamente" }),
    );
    expect(
      await screen.findByLabelText("Código de instalação"),
    ).toBeInTheDocument();
  });

  it("keeps setup retry available after a temporary status failure", async () => {
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error("network unavailable"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ available: true, codeReady: true }),
      } as Response);
    render(<AuthRecoveryForm mode="setup" />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Tentar novamente" }),
    );
    expect(
      await screen.findByLabelText("Código de instalação"),
    ).toBeInTheDocument();
  });

  it("does not submit a reset password without a link token", async () => {
    window.history.replaceState({}, "", "/painel-web/redefinir-senha");
    render(<AuthRecoveryForm mode="reset" />);
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "a-new-secure-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirme a senha"), {
      target: { value: "a-new-secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "link de redefinição está ausente",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("hides the setup route when the API reports it unavailable", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ available: false, codeReady: false }),
    } as Response);
    render(<AuthRecoveryForm mode="setup" />);
    await waitFor(() =>
      expect(screen.queryByText("Configurar administrador")).toBeNull(),
    );
    expect(screen.queryByLabelText("Código de instalação")).toBeNull();
  });

  it("validates the invitation token before showing activation and submitting", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({ ok: true, status: 204 } as Response)
      .mockResolvedValueOnce({ ok: false, status: 400 } as Response);
    window.history.replaceState(
      {},
      "",
      "/painel-web/ativar-conta#token=" + "A".repeat(43),
    );
    render(<AuthRecoveryForm mode="activate" />);
    await screen.findByLabelText("E-mail");
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "editor@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "a-new-secure-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirme a senha"), {
      target: { value: "a-new-secure-password" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        "/api/auth/activate-account",
        expect.objectContaining({
          body: JSON.stringify({
            email: "editor@example.com",
            token: "A".repeat(43),
            password: "a-new-secure-password",
          }),
        }),
      ),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Confira seu e-mail ou solicite outro link ao administrador.",
    );
  });

  it("keeps an activation token through Strict Mode effect replay", async () => {
    const token = "A".repeat(43);
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 204 } as Response);
    window.history.replaceState(
      {},
      "",
      "/painel-web/ativar-conta#token=" + token,
    );

    render(
      <StrictMode>
        <AuthRecoveryForm mode="activate" />
      </StrictMode>,
    );

    await screen.findByLabelText("E-mail");
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(fetch).toHaveBeenCalledWith(
      "/api/auth/validate-invitation",
      expect.objectContaining({ body: JSON.stringify({ token }) }),
    );
    expect(window.location.hash).toBe("#token=" + token);
  });

  it("treats a malformed invitation response as an invalid link", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 422 } as Response);
    window.history.replaceState(
      {},
      "",
      "/painel-web/ativar-conta#token=" + "A".repeat(65),
    );
    render(<AuthRecoveryForm mode="activate" />);
    expect(
      await screen.findByRole("heading", { name: "PÁGINA NÃO ENCONTRADA" }),
    ).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      "/api/auth/validate-invitation",
      expect.objectContaining({
        body: JSON.stringify({ token: "A".repeat(65) }),
      }),
    );
  });

  it("rejects passwords above the UTF-8 byte limit before sending", async () => {
    window.history.replaceState(
      {},
      "",
      "/painel-web/redefinir-senha#token=valid-token",
    );
    render(<AuthRecoveryForm mode="reset" />);
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "á".repeat(37) },
    });
    fireEvent.change(screen.getByLabelText("Confirme a senha"), {
      target: { value: "á".repeat(37) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A senha deve ter no máximo 72 bytes em UTF-8.",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("applies the UTF-8 password limit to account activation", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 204 } as Response);
    window.history.replaceState(
      {},
      "",
      "/painel-web/ativar-conta#token=" + "A".repeat(43),
    );
    render(<AuthRecoveryForm mode="activate" />);
    await screen.findByLabelText("E-mail");
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "editor@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "á".repeat(37) },
    });
    fireEvent.change(screen.getByLabelText("Confirme a senha"), {
      target: { value: "á".repeat(37) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A senha deve ter no máximo 72 bytes em UTF-8.",
    );
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      "/api/auth/validate-invitation",
      expect.anything(),
    );
  });
});
