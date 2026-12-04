import { afterEach, describe, expect, it, vi } from "vitest";

async function loadSessionRefresh() {
  vi.resetModules();
  return import("./session-refresh");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("admin session refresh", () => {
  it("shares one refresh request among concurrent callers", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const { refreshSession } = await loadSessionRefresh();

    await expect(
      Promise.all([refreshSession(), refreshSession()]),
    ).resolves.toEqual([true, true]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries once after a successful refresh and returns ordinary responses directly", async () => {
    const ordinary = new Response("ok", { status: 200 });
    const fetchMock = vi.fn().mockResolvedValueOnce(ordinary);
    vi.stubGlobal("fetch", fetchMock);
    const { fetchWithSessionRefresh } = await loadSessionRefresh();
    await expect(fetchWithSessionRefresh("/api/data")).resolves.toBe(ordinary);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock
      .mockResolvedValueOnce(new Response("expired", { status: 401 }))
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce(new Response("recovered", { status: 200 }));
    const retry = await fetchWithSessionRefresh("/api/data", {
      method: "POST",
    });
    expect(retry.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("notifies the shell and returns the original 401 when refresh is rejected", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("expired", { status: 401 }))
      .mockResolvedValueOnce({ ok: false });
    vi.stubGlobal("fetch", fetchMock);
    const { fetchWithSessionRefresh, SESSION_EXPIRED_EVENT } =
      await loadSessionRefresh();
    const listener = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, listener);

    const response = await fetchWithSessionRefresh("/api/data");
    expect(response.status).toBe(401);
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener(SESSION_EXPIRED_EVENT, listener);
  });
});
