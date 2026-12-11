import { afterEach, describe, expect, it, vi } from "vitest";

const entries = [
  { path: "/manual?ref=Q1", target_url: "https://cdn.test/manual-q1.pdf" },
  { path: "/manual", target_url: "https://cdn.test/manual.pdf" },
  { path: "invalid", target_url: 42 },
];

async function loadResolver() {
  vi.resetModules();
  return import("./resolve");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("resolveRedirect", () => {
  it("strips locale prefixes and prefers an exact pathname plus query", async () => {
    vi.stubEnv("CMS_API_BASE_URL", "https://api.test");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, json: async () => entries }),
    );
    const { resolveRedirect } = await loadResolver();

    await expect(resolveRedirect("/en/manual", "?ref=Q1")).resolves.toBe(
      "https://cdn.test/manual-q1.pdf",
    );
    await expect(resolveRedirect("/es/manual", "?ref=missing")).resolves.toBe(
      "https://cdn.test/manual.pdf",
    );
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("does not fetch for reserved routes and degrades on API failures", async () => {
    vi.stubEnv("CMS_API_BASE_URL", "https://api.test");
    const fetchMock = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);
    const { resolveRedirect } = await loadResolver();

    await expect(resolveRedirect("/en/admin/users", "")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(resolveRedirect("/legacy", "")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns no redirect when the CMS API base URL is not configured", async () => {
    vi.stubEnv("CMS_API_BASE_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { resolveRedirect } = await loadResolver();

    await expect(resolveRedirect("/legacy", "")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
