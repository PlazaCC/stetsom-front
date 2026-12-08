import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  hasConsent: false,
  pathname: "/pt/produtos",
  flush: vi.fn(),
  record: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));
vi.mock("@/lib/analytics", () => ({
  ANALYTICS_CONSENT_EVENT: "stetsom:analytics-consent",
  flushAnalyticsEvents: mocks.flush,
  hasAnalyticsConsent: () => mocks.hasConsent,
  recordSiteEvent: mocks.record,
}));

import { SiteAnalytics } from "./site-analytics";

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();
  readonly disconnect = vi.fn();

  constructor(private readonly callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.instances.push(this);
  }

  emit(target: Element) {
    this.callback(
      [
        {
          target,
          isIntersecting: true,
          intersectionRatio: 1,
        } as IntersectionObserverEntry,
      ],
      this as unknown as IntersectionObserver,
    );
  }
}

describe("public site analytics instrumentation", () => {
  beforeEach(() => {
    mocks.hasConsent = false;
    mocks.pathname = "/pt/produtos";
    mocks.record.mockClear();
    FakeIntersectionObserver.instances = [];
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    window.history.replaceState({}, "", "/pt/produtos");
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("tracks institutional link clicks with a stable id and sanitized destination", () => {
    const { getByRole } = render(
      <>
        <SiteAnalytics />
        <header data-analytics-section="header">
          <a
            data-analytics-id="header-support"
            data-analytics-position="2"
            href="https://partner.example/en/suporte?email=private@example.test#form"
            onClick={(event) => event.preventDefault()}
          >
            Suporte
          </a>
        </header>
      </>,
    );

    fireEvent.click(getByRole("link", { name: "Suporte" }));

    expect(mocks.record).toHaveBeenCalledWith("content_click", {
      elementId: "header-support",
      section: "header",
      source: "header",
      destination: "partner.example",
      position: 2,
    });
  });

  it("measures visible impressions only after consent, including a later choice", () => {
    const { getByRole } = render(
      <>
        <SiteAnalytics />
        <button
          data-analytics-impression-id="faq-shipping"
          data-analytics-section="faq"
          data-analytics-position="1"
        >
          Entrega
        </button>
      </>,
    );
    const target = getByRole("button", { name: "Entrega" });
    const observer = FakeIntersectionObserver.instances[0];
    if (!observer) throw new Error("Expected an impression observer");

    observer.emit(target);
    expect(mocks.record).not.toHaveBeenCalledWith(
      "content_impression",
      expect.anything(),
    );
    expect(observer.observe).not.toHaveBeenCalled();

    mocks.hasConsent = true;
    window.dispatchEvent(new Event("stetsom:analytics-consent"));
    observer.emit(target);

    expect(mocks.record).toHaveBeenCalledWith("content_impression", {
      elementId: "faq-shipping",
      section: "faq",
      source: "faq",
      position: 1,
    });
    expect(observer.unobserve).toHaveBeenCalledWith(target);
  });

  it("observes impression items added after the page has mounted", async () => {
    mocks.hasConsent = true;
    render(<SiteAnalytics />);
    const observer = FakeIntersectionObserver.instances[0];
    if (!observer) throw new Error("Expected an impression observer");

    const dynamicItem = document.createElement("button");
    dynamicItem.dataset.analyticsImpressionId = "social-post-42";
    dynamicItem.dataset.analyticsSection = "social-feed";
    document.body.appendChild(dynamicItem);

    await waitFor(() =>
      expect(observer.observe).toHaveBeenCalledWith(dynamicItem),
    );
    observer.emit(dynamicItem);

    expect(mocks.record).toHaveBeenCalledWith("content_impression", {
      elementId: "social-post-42",
      section: "social-feed",
      source: "social-feed",
    });
    dynamicItem.remove();
  });

  it("does not attach public measurement to CMS preview pages", () => {
    mocks.pathname = "/pt/preview-pagina";
    render(
      <>
        <SiteAnalytics />
        <footer data-analytics-section="footer">
          <a
            data-analytics-id="footer-legal"
            href="https://legal.example/privacy"
            onClick={(event) => event.preventDefault()}
          >
            Privacidade
          </a>
        </footer>
      </>,
    );

    expect(mocks.record).not.toHaveBeenCalled();
    fireEvent.click(document.querySelector("a") as HTMLAnchorElement);
    expect(mocks.record).not.toHaveBeenCalled();
    expect(FakeIntersectionObserver.instances).toHaveLength(0);
  });

  it("records an exit against the page being left during navigation", () => {
    mocks.hasConsent = true;
    const { unmount } = render(
      <>
        <main data-analytics-content-id="cms-page:page-123" />
        <SiteAnalytics />
      </>,
    );

    expect(mocks.record).toHaveBeenCalledWith("page_view", {
      pageType: "catalog",
      contentId: "cms-page:page-123",
    });
    unmount();

    expect(mocks.record).toHaveBeenCalledWith(
      "page_exit",
      expect.objectContaining({
        pageType: "catalog",
        exitKind: "navigation",
        contentId: "cms-page:page-123",
      }),
      "/pt/produtos",
    );
  });

  it("includes stable category and line IDs in catalog page views", () => {
    mocks.hasConsent = true;
    render(
      <>
        <main
          data-analytics-content-id="catalog:line-1"
          data-analytics-category-id="category-1"
          data-analytics-line-id="line-1"
        />
        <SiteAnalytics />
      </>,
    );

    expect(mocks.record).toHaveBeenCalledWith("page_view", {
      pageType: "catalog",
      contentId: "catalog:line-1",
      categoryId: "category-1",
      lineId: "line-1",
    });
  });
});
