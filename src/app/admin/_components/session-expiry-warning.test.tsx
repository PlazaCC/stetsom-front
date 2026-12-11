import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const dialog = vi.hoisted(() => ({
  props: null as null | {
    open: boolean;
    description: string;
    onConfirm: () => void;
    onCancel: () => void;
  },
}));
vi.mock("@/api/stetsom", () => ({
  useGetApiAuthMe: () => ({ data: { time_zone: "America/Sao_Paulo" } }),
}));
vi.mock("./crud/admin-confirm-dialog", () => ({
  AdminConfirmDialog: (props: typeof dialog.props) => {
    dialog.props = props;
    return props?.open ? (
      <section role="dialog">
        <p>{props.description}</p>
        <button onClick={props.onConfirm}>Nova sessão</button>
        <button onClick={props.onCancel}>Agora não</button>
      </section>
    ) : null;
  },
}));

import { SessionExpiryWarning } from "./session-expiry-warning";

describe("SessionExpiryWarning", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-03T12:00:00.000Z"));
    window.sessionStorage.clear();
    dialog.props = null;
  });
  afterEach(() => vi.useRealTimers());

  it("warns ten minutes before expiration and persists a dismissal for this session", async () => {
    const endsAt = Date.now() + 20 * 60 * 1000;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          refreshExpiresAt: new Date(endsAt).toISOString(),
        }),
      }),
    );
    render(<SessionExpiryWarning />);
    await act(async () => {});
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(10 * 60 * 1000));
    expect(screen.getByRole("dialog")).toHaveTextContent("A sessão termina às");
    fireEvent.click(screen.getByRole("button", { name: "Agora não" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      window.sessionStorage.getItem("stetsom:session-warning-dismissed"),
    ).toBe(String(endsAt));
  });

  it("opens a fresh login tab and ignores malformed or failed session checks", async () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ refreshExpiresAt: "invalid" }),
    });
    vi.stubGlobal("fetch", fetch);
    const view = render(<SessionExpiryWarning />);
    await act(async () => {});
    expect(dialog.props?.open).toBe(false);
    expect(fetch).toHaveBeenCalledWith("/api/auth/session", {
      cache: "no-store",
    });

    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        refreshExpiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      }),
    });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    await act(async () => {});
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Nova sessão" }));
    expect(open).toHaveBeenCalledWith(
      "/painel-web/login?redirect=%2Fpainel-web",
      "_blank",
      "noopener",
    );
    view.unmount();

    fetch.mockRejectedValueOnce(new Error("offline"));
    render(<SessionExpiryWarning />);
    await act(async () => {});
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
