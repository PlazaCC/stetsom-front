import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const loadAnalytics = async () => {
  vi.resetModules();
  return import("./analytics");
};

describe("privacy-first minimal site analytics", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.lang = "pt-BR";
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ consent_token: "signed-token" }), {
            status: 202,
          }),
      ),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("does not collect or send before the visitor accepts measurement", async () => {
    const analytics = await loadAnalytics();
    analytics.recordSiteEvent("page_view");
    expect(analytics.hasAnalyticsConsent()).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends only small daily counters and never persists session, URL or search text", async () => {
    const analytics = await loadAnalytics();
    analytics.setConsentVersion("privacy-v1");
    analytics.setAnalyticsConsent(true, "privacy-v1", "signed-token");
    analytics.recordSiteEvent("page_view", {
      pageType: "content",
      contentId: "cms-page:home",
    });
    analytics.recordSiteEvent("search", {
      term: "manual amplificador",
      resultCount: 0,
    });
    await vi.runOnlyPendingTimersAsync();
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({ consent: true, catalog_version: 8 });
    expect(body.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "page_view",
          count: 1,
          locale: "pt",
          content_id: "cms-page:home",
          content_type: "page",
        }),
        expect.objectContaining({ name: "search", count: 1 }),
        expect.objectContaining({ name: "search_no_results", count: 1 }),
      ]),
    );
    expect(JSON.stringify(body)).not.toMatch(
      /manual amplificador|session_id|visitor_id|path|term/,
    );
    expect(sessionStorage.length).toBe(0);
  });

  it("keeps catalog page views in the page report filter", async () => {
    const analytics = await loadAnalytics();
    analytics.setConsentVersion("privacy-catalog-page");
    analytics.setAnalyticsConsent(true, "privacy-catalog-page", "signed-token");
    analytics.recordSiteEvent("page_view", {
      pageType: "catalog",
      contentId: "cms-page:catalog",
    });
    await vi.runOnlyPendingTimersAsync();

    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body));
    expect(body.events).toContainEqual(
      expect.objectContaining({
        name: "page_view",
        content_id: "cms-page:catalog",
        content_type: "page",
      }),
    );
  });

  it("aggregates content identifiers by type and maps service and form actions", async () => {
    const analytics = await loadAnalytics();
    analytics.setConsentVersion("privacy-v2");
    analytics.setAnalyticsConsent(true, "privacy-v2", "signed-token");
    analytics.recordSiteEvent("product_view", { productId: "product-1" });
    analytics.recordSiteEvent("material_download", {
      materialId: "manual-1",
      contentType: "manual",
    });
    analytics.recordSiteEvent("map_search", {
      resultCount: 0,
      region: "Campinas",
    });
    analytics.recordSiteEvent("form_submit", {
      department: "sales",
      email: "person@example.test",
    });
    await vi.runOnlyPendingTimersAsync();
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body));
    expect(body.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "product_view",
          content_id: "product-1",
          content_type: "product",
        }),
        expect.objectContaining({
          name: "material_download",
          content_id: "manual-1",
          content_type: "manual",
        }),
        expect.objectContaining({ name: "service_search" }),
        expect.objectContaining({ name: "service_search_no_results" }),
        expect.objectContaining({ name: "form_submit" }),
      ]),
    );
    expect(JSON.stringify(body)).not.toMatch(/Campinas|sales|person@example/);
  });

  it("maps detailed actions to providers with a strict parameter allowlist", async () => {
    const analytics = await loadAnalytics();
    analytics.setConsentVersion("privacy-v3");
    analytics.setAnalyticsConsent(true, "privacy-v3", "signed-token");
    const gtag = vi.fn();
    const plausible = vi.fn();
    (window as Window & { gtag?: typeof gtag }).gtag = gtag;
    (window as Window & { plausible?: typeof plausible }).plausible = plausible;
    analytics.recordSiteEvent("search", {
      term: "private query",
      resultCount: 4,
      pageType: "catalog",
    });
    await vi.runOnlyPendingTimersAsync();
    expect(gtag).toHaveBeenCalledWith("event", "search", {
      resultCount: 4,
      pageType: "catalog",
    });
    expect(plausible).toHaveBeenCalledWith("search", {
      props: { resultCount: 4, pageType: "catalog" },
    });
    expect(JSON.stringify(vi.mocked(fetch).mock.calls)).not.toContain(
      "private query",
    );
  });

  it("leaves page views to each provider's automatic tracking", async () => {
    const analytics = await loadAnalytics();
    analytics.setConsentVersion("privacy-page-view");
    analytics.setAnalyticsConsent(true, "privacy-page-view", "signed-token");
    const gtag = vi.fn();
    const plausible = vi.fn();
    (window as Window & { gtag?: typeof gtag }).gtag = gtag;
    (window as Window & { plausible?: typeof plausible }).plausible = plausible;

    analytics.recordSiteEvent("page_view", { pageType: "content" });

    expect(gtag).not.toHaveBeenCalled();
    expect(plausible).not.toHaveBeenCalled();
  });

  it("forwards contextual actions to providers without storing them internally", async () => {
    const analytics = await loadAnalytics();
    analytics.setConsentVersion("privacy-v3");
    analytics.setAnalyticsConsent(true, "privacy-v3", "signed-token");
    const gtag = vi.fn();
    const plausible = vi.fn();
    (window as Window & { gtag?: typeof gtag }).gtag = gtag;
    (window as Window & { plausible?: typeof plausible }).plausible = plausible;

    analytics.recordSiteEvent("compare", {
      context: "add",
      productId: "product-42",
      comparisonSize: 2,
      email: "person@example.test",
      latitude: -23.55,
    });
    await vi.runOnlyPendingTimersAsync();

    const providerProperties = {
      context: "add",
      productId: "product-42",
      comparisonSize: 2,
    };
    expect(gtag).toHaveBeenCalledWith("event", "compare", providerProperties);
    expect(plausible).toHaveBeenCalledWith("compare", {
      props: providerProperties,
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(JSON.stringify(vi.mocked(fetch).mock.calls)).not.toMatch(
      /product-42|person@example|latitude/,
    );
  });

  it("records consent choices and returns the server token", async () => {
    const analytics = await loadAnalytics();
    await expect(
      analytics.recordPrivacyConsentChoice(true, "privacy-v4"),
    ).resolves.toBe("signed-token");
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({
      analytics_allowed: true,
      consent_version: "privacy-v4",
    });
    expect(body.subject_id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("renews a saved consent token when it is expired or close to expiry", async () => {
    const analytics = await loadAnalytics();
    const subjectId = "00000000-0000-4000-8000-000000000001";
    const expiredPayload = btoa(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 2 * 86400 }),
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
    localStorage.setItem(
      "stetsom-cookie-consent-choice",
      "privacy-v6:accepted",
    );
    localStorage.setItem("stetsom-cookie-consent-subject", subjectId);
    localStorage.setItem(
      "stetsom-cookie-consent-token",
      `header.${expiredPayload}.signature`,
    );

    await expect(
      analytics.recordPrivacyConsentChoice(true, "privacy-v6"),
    ).resolves.toBe("signed-token");

    expect(fetch).toHaveBeenCalledOnce();
    expect(
      JSON.parse(String(vi.mocked(fetch).mock.calls[0]?.[1]?.body)),
    ).toMatchObject({
      subject_id: subjectId,
      analytics_allowed: true,
      consent_version: "privacy-v6",
    });
    expect(localStorage.getItem("stetsom-cookie-consent-token")).toBe(
      "signed-token",
    );
  });

  it("reuses a saved consent token while it has a safe lifetime remaining", async () => {
    const analytics = await loadAnalytics();
    const usablePayload = btoa(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 30 * 86400 }),
    )
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
    const token = `header.${usablePayload}.signature`;
    localStorage.setItem(
      "stetsom-cookie-consent-choice",
      "privacy-v7:accepted",
    );
    localStorage.setItem("stetsom-cookie-consent-token", token);

    await expect(
      analytics.recordPrivacyConsentChoice(true, "privacy-v7"),
    ).resolves.toBe(token);

    expect(fetch).not.toHaveBeenCalled();
  });

  it("clears buffered counts and optional provider scripts when consent is revoked", async () => {
    const analytics = await loadAnalytics();
    analytics.setConsentVersion("privacy-v5");
    analytics.setAnalyticsConsent(true, "privacy-v5", "signed-token");
    analytics.recordSiteEvent("page_view");
    const script = document.createElement("script");
    script.dataset.stetsomGa4 = "true";
    document.head.appendChild(script);
    analytics.setAnalyticsConsent(false, "privacy-v5");
    await vi.runOnlyPendingTimersAsync();
    expect(analytics.hasAnalyticsConsent()).toBe(false);
    expect(document.querySelector("[data-stetsom-ga4]")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
