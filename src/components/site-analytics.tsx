"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  ANALYTICS_CONSENT_EVENT,
  flushAnalyticsEvents,
  hasAnalyticsConsent,
  recordSiteEvent,
} from "@/lib/analytics";
import {
  getAnalyticsDestination,
  isAnalyticsPreview,
} from "@/lib/analytics-dom";

export function SiteAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (isAnalyticsPreview(pathname, window.location.search)) return;

    const pageType = pathname.includes("/produto/")
      ? "product"
      : pathname.includes("/suporte")
        ? "support"
        : pathname.includes("/produtos")
          ? "catalog"
          : "content";
    const contentId = document.querySelector<HTMLElement>(
      "[data-analytics-content-id]",
    )?.dataset.analyticsContentId;
    const catalogContext = document.querySelector<HTMLElement>(
      "[data-analytics-category-id], [data-analytics-line-id]",
    )?.dataset;
    const pageStartedAt = Date.now();
    recordSiteEvent("page_view", {
      pageType,
      ...(contentId ? { contentId } : {}),
      ...(pageType === "catalog" && catalogContext?.analyticsCategoryId
        ? { categoryId: catalogContext.analyticsCategoryId }
        : {}),
      ...(pageType === "catalog" && catalogContext?.analyticsLineId
        ? { lineId: catalogContext.analyticsLineId }
        : {}),
    });
    let pageExitRecorded = false;
    const recordPageExit = (exitKind: "navigation" | "pagehide") => {
      if (pageExitRecorded) return;
      pageExitRecorded = true;
      recordSiteEvent(
        "page_exit",
        {
          pageType,
          durationSeconds: Math.max(
            0,
            Math.floor((Date.now() - pageStartedAt) / 1000),
          ),
          exitKind,
          ...(contentId ? { contentId } : {}),
        },
        pathname,
      );
      if (exitKind === "pagehide") void flushAnalyticsEvents();
    };
    const onPageHide = () => recordPageExit("pagehide");
    window.addEventListener("pagehide", onPageHide);

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[data-analytics-id]");
      if (!link) return;
      const section = link.closest<HTMLElement>("[data-analytics-section]")
        ?.dataset.analyticsSection;
      const elementId = link.dataset.analyticsId;
      if (!section || !elementId) return;

      const position = Number(link.dataset.analyticsPosition);
      recordSiteEvent("content_click", {
        elementId,
        section,
        source: section,
        destination: getAnalyticsDestination(link.href, window.location.origin),
        ...(Number.isInteger(position) && position > 0 ? { position } : {}),
      });
    };

    document.addEventListener("click", onClick);
    const reportedImpressions = new WeakSet<HTMLElement>();
    const impressionSelector = "[data-analytics-impression-id]";

    const impressionObserver =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting || entry.intersectionRatio < 0.5)
                  continue;
                if (!hasAnalyticsConsent()) continue;
                const element = entry.target as HTMLElement;
                if (reportedImpressions.has(element)) continue;
                const {
                  analyticsImpressionId,
                  analyticsSection,
                  analyticsPosition,
                } = element.dataset;
                if (!analyticsImpressionId || !analyticsSection) continue;
                const position = Number(analyticsPosition);
                recordSiteEvent("content_impression", {
                  elementId: analyticsImpressionId,
                  section: analyticsSection,
                  source: analyticsSection,
                  ...(Number.isInteger(position) && position > 0
                    ? { position }
                    : {}),
                });
                reportedImpressions.add(element);
                impressionObserver?.unobserve(element);
              }
            },
            { threshold: 0.5 },
          );

    const observeVisibleContent = () => {
      const elements = document.querySelectorAll<HTMLElement>(
        "[data-analytics-impression-id]",
      );
      if (!hasAnalyticsConsent()) {
        elements.forEach((element) => impressionObserver?.unobserve(element));
        return;
      }
      elements.forEach((element) => {
        if (!reportedImpressions.has(element))
          impressionObserver?.observe(element);
      });
    };
    const collectImpressionElements = (node: Node) => {
      if (!(node instanceof HTMLElement)) return [];
      const elements: HTMLElement[] = [];
      if (node.matches(impressionSelector)) elements.push(node);
      elements.push(...node.querySelectorAll<HTMLElement>(impressionSelector));
      return elements;
    };
    const contentMutationObserver =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver((records) => {
            for (const record of records) {
              for (const node of record.removedNodes) {
                collectImpressionElements(node).forEach((element) =>
                  impressionObserver?.unobserve(element),
                );
              }
              if (!hasAnalyticsConsent()) continue;
              for (const node of record.addedNodes) {
                collectImpressionElements(node).forEach((element) => {
                  if (!reportedImpressions.has(element))
                    impressionObserver?.observe(element);
                });
              }
            }
          });
    const onConsentChanged = () => observeVisibleContent();
    observeVisibleContent();
    contentMutationObserver?.observe(document.body, {
      childList: true,
      subtree: true,
    });
    window.addEventListener(ANALYTICS_CONSENT_EVENT, onConsentChanged);

    return () => {
      recordPageExit("navigation");
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("click", onClick);
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, onConsentChanged);
      impressionObserver?.disconnect();
      contentMutationObserver?.disconnect();
    };
  }, [pathname]);
  return null;
}
