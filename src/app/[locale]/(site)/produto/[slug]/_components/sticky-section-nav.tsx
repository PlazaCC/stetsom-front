"use client";

import { cn, getHeaderHeight } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

const SECTION_IDS = ["related", "specifications"] as const;
type SectionId = "overview" | (typeof SECTION_IDS)[number];

const SCROLL_TOLERANCE = 2;
const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
]);

function getMaxScrollTop() {
  const scroller = document.scrollingElement ?? document.documentElement;
  return scroller.scrollHeight - scroller.clientHeight;
}

export function StickySectionNav({
  previewMode = false,
  onNavigate,
  onSectionView,
}: {
  previewMode?: boolean;
  onNavigate?: (section: SectionId) => void;
  onSectionView?: (section: SectionId) => void;
}) {
  const t = useTranslations("ProductDetail");
  const [activeSection, setActiveSection] = useState<SectionId>("overview");
  const navRef = useRef<HTMLDivElement>(null);
  const scrollTarget = useRef<number | null>(null);
  const viewedSections = useRef(new Set<SectionId>());
  const reduceMotion = useReducedMotion();
  const getStickyOffset = useCallback(
    () =>
      (previewMode ? 0 : getHeaderHeight()) +
      (navRef.current?.offsetHeight ?? 0),
    [previewMode],
  );

  const sections = [
    { id: "overview", label: t("overview") },
    { id: "specifications", label: t("specifications") },
    { id: "related", label: t("related") },
  ] as const;

  useEffect(() => {
    if (previewMode || activeSection === "overview") return;
    if (viewedSections.current.has(activeSection)) return;
    viewedSections.current.add(activeSection);
    onSectionView?.(activeSection);
  }, [activeSection, onSectionView, previewMode]);

  useEffect(() => {
    const handleScroll = () => {
      if (scrollTarget.current !== null) {
        if (Math.abs(window.scrollY - scrollTarget.current) <= SCROLL_TOLERANCE)
          scrollTarget.current = null;
        return;
      }

      const offset = getStickyOffset() + SCROLL_TOLERANCE;
      const maxTop = getMaxScrollTop();
      const atBottom =
        maxTop > 0 && window.scrollY >= maxTop - SCROLL_TOLERANCE;
      const visibleSection = SECTION_IDS.find((id) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return (
          top !== undefined &&
          (top <= offset ||
            (id === "related" && atBottom && top < window.innerHeight))
        );
      });
      setActiveSection(visibleSection ?? "overview");
    };

    const resumeTracking = () => {
      if (scrollTarget.current === null) return;
      scrollTarget.current = null;
      handleScroll();
    };
    const handleScrollKey = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) resumeTracking();
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("scrollend", resumeTracking);
    window.addEventListener("wheel", resumeTracking, { passive: true });
    window.addEventListener("touchmove", resumeTracking, { passive: true });
    window.addEventListener("keydown", handleScrollKey);
    window.addEventListener("resize", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("scrollend", resumeTracking);
      window.removeEventListener("wheel", resumeTracking);
      window.removeEventListener("touchmove", resumeTracking);
      window.removeEventListener("keydown", handleScrollKey);
      window.removeEventListener("resize", handleScroll);
    };
  }, [getStickyOffset]);

  const scrollTo = (id: SectionId) => {
    onNavigate?.(id);
    let top = 0;
    if (id !== "overview") {
      const section = document.getElementById(id);
      if (!section) return;
      top =
        section.getBoundingClientRect().top +
        window.scrollY -
        getStickyOffset();
    }
    top = Math.max(0, Math.min(top, getMaxScrollTop()));
    setActiveSection(id);
    scrollTarget.current =
      Math.abs(window.scrollY - top) > SCROLL_TOLERANCE ? top : null;
    window.scrollTo({ top, behavior: reduceMotion ? "instant" : "smooth" });
  };

  return (
    <div
      ref={navRef}
      className={cn(
        // z-30 keeps this bar above the page content but BELOW the site header
        // (z-50) and the mobile backdrop (z-40) — so the header's language
        // selector (desktop dropdown and mobile drawer) always paints on top
        // and both controls stay clickable.
        "sticky z-30 w-full border-t border-zinc-200 bg-white",
        previewMode ? "top-0" : "top-header",
      )}
    >
      <div className="flex justify-center gap-5 px-5 py-4 lg:px-42.5">
        {sections.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={activeSection === id ? "location" : undefined}
            onClick={() => scrollTo(id)}
            className={cn(
              "relative pb-1 font-sans text-base font-medium tracking-wide uppercase transition-colors",
              activeSection === id
                ? "text-brand-dark"
                : "text-muted-foreground hover:text-brand-dark",
            )}
          >
            {label}
            {activeSection === id && (
              <motion.div
                layoutId="section-indicator"
                className="absolute bottom-0 left-0 h-0.5 w-full bg-brand"
                transition={{ type: "spring", stiffness: 400, damping: 35 }}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
