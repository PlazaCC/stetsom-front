import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/session-refresh";

vi.mock("./crud/admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({
    open,
    title,
    description,
    confirmLabel,
    cancelLabel,
    onConfirm,
    onCancel,
  }: {
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    cancelLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
  }) =>
    open ? (
      <div role="dialog">
        <h2>{title}</h2>
        <p>{description}</p>
        <button type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel}>
          {cancelLabel}
        </button>
      </div>
    ) : null,
}));

import { SessionExpiredDialog } from "./session-expired-dialog";

afterEach(() => vi.restoreAllMocks());

describe("SessionExpiredDialog", () => {
  it("opens after expiry, preserves the current page on cancel and offers sign-in in a new tab", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<SessionExpiredDialog />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)));
    expect(
      screen.getByRole("heading", { name: "Sua sessão expirou" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/não perder o que está editando/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    act(() => window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)));
    fireEvent.click(screen.getByRole("button", { name: "Entrar em nova aba" }));
    expect(open).toHaveBeenCalledWith(
      "/painel-web/login?redirect=%2Fpainel-web",
      "_blank",
      "noopener",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
