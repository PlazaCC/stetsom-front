import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const analytics = vi.hoisted(() => ({
  hasConsent: false,
  record: vi.fn(),
}));

vi.mock("@/lib/analytics", () => ({
  ANALYTICS_CONSENT_EVENT: "stetsom:analytics-consent",
  hasAnalyticsConsent: () => analytics.hasConsent,
  recordSiteEvent: analytics.record,
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    onClick,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: unknown }) => (
    <a
      href={typeof href === "string" ? href : "/produtos"}
      {...props}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    />
  ),
}));
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt?: string; src?: string }) => (
    <span data-image-alt={alt} data-image-src={src} />
  ),
}));

class IntersectionObserverMock {
  static instances: IntersectionObserverMock[] = [];
  callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    IntersectionObserverMock.instances.push(this);
  }

  observe() {}
  disconnect() {}
  unobserve() {}

  intersect(ratio: number) {
    this.callback(
      [
        {
          isIntersecting: ratio > 0,
          intersectionRatio: ratio,
          target: document.createElement("a"),
          boundingClientRect: {} as DOMRectReadOnly,
          intersectionRect: {} as DOMRectReadOnly,
          rootBounds: null,
          time: 0,
        },
      ],
      this as unknown as IntersectionObserver,
    );
  }
}

import { ProductCard } from "./product-card";

describe("ProductCard analytics", () => {
  beforeEach(() => {
    analytics.hasConsent = false;
    analytics.record.mockClear();
    IntersectionObserverMock.instances = [];
    vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("anchors discontinued badges to the bottom-left of the product image", () => {
    render(
      <ProductCard
        analyticsProductId="product-1"
        name="Amplificador"
        category="Áudio"
        badge="Descontinuado"
        badgeTone="discontinued"
      />,
    );

    expect(screen.getByText("Descontinuado")).toHaveClass("bottom-2", "left-2");
  });

  it("records one visible impression after consent is granted", () => {
    render(
      <ProductCard
        analyticsProductId="product-1"
        analyticsCategoryId="category-1"
        analyticsPosition={8}
        analyticsSource="catalog"
        name="Amplificador"
        category="Áudio"
      />,
    );

    IntersectionObserverMock.instances[0]?.intersect(0.75);
    expect(analytics.record).not.toHaveBeenCalled();

    analytics.hasConsent = true;
    window.dispatchEvent(new Event("stetsom:analytics-consent"));
    window.dispatchEvent(new Event("stetsom:analytics-consent"));

    expect(analytics.record).toHaveBeenCalledTimes(1);
    expect(analytics.record).toHaveBeenCalledWith("product_impression", {
      productId: "product-1",
      categoryId: "category-1",
      position: 8,
      source: "catalog",
    });
  });

  it("records category, list position and source when clicked", () => {
    render(
      <ProductCard
        analyticsProductId="product-1"
        analyticsCategoryId="category-1"
        analyticsPosition={8}
        analyticsSource="catalog"
        analyticsSearchTerm="  amplifier   "
        analyticsResultCount={42}
        name="Amplificador"
        category="Áudio"
      />,
    );

    fireEvent.click(screen.getByRole("link"));

    expect(analytics.record).toHaveBeenNthCalledWith(1, "product_click", {
      productId: "product-1",
      categoryId: "category-1",
      position: 8,
      source: "catalog",
    });
    expect(analytics.record).toHaveBeenNthCalledWith(2, "search_select", {
      term: "amplifier",
      productId: "product-1",
      context: "catalog",
      resultCount: 42,
      resultPosition: 8,
    });
  });
});
