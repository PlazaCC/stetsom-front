import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("motion/react", () => ({
  useReducedMotion: () => false,
  motion: {
    div: ({
      children,
      layoutId,
      transition,
      ...props
    }: React.PropsWithChildren<Record<string, unknown>>) => {
      void layoutId;
      void transition;
      return <div {...props}>{children}</div>;
    },
  },
}));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) =>
    ({
      overview: "Visão geral",
      specifications: "Especificações",
      related: "Relacionados",
    })[key] ?? key,
}));
vi.mock("@/lib/utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/utils")>()),
  getHeaderHeight: () => 80,
}));

import { StickySectionNav } from "./sticky-section-nav";

function scrollToPosition(scrollY: number) {
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    value: scrollY,
  });
  act(() => window.dispatchEvent(new Event("scroll")));
}

function renderSections(previewMode = false) {
  const view = render(
    <>
      <StickySectionNav previewMode={previewMode} />
      <section id="specifications" data-testid="specifications" />
      <section id="related" data-testid="related" />
    </>,
  );
  screen.getByTestId("specifications").getBoundingClientRect = () =>
    ({ top: 500 - window.scrollY }) as DOMRect;
  screen.getByTestId("related").getBoundingClientRect = () =>
    ({ top: 1100 - window.scrollY }) as DOMRect;
  Object.defineProperty(view.container.firstElementChild, "offsetHeight", {
    value: 90,
  });
  return view;
}

describe("StickySectionNav", () => {
  beforeEach(() => {
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(
      1700,
    );
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
      850,
    );
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("highlights the clicked section immediately and tracks manual scroll after arrival", () => {
    renderSections();
    const overview = screen.getByRole("button", { name: "Visão geral" });
    const specs = screen.getByRole("button", { name: "Especificações" });
    const related = screen.getByRole("button", { name: "Relacionados" });

    fireEvent.click(specs);
    expect(window.scrollTo).toHaveBeenLastCalledWith({
      top: 330,
      behavior: "smooth",
    });
    expect(specs).toHaveAttribute("aria-current", "location");
    scrollToPosition(250);
    expect(specs).toHaveAttribute("aria-current", "location");
    scrollToPosition(330);

    fireEvent.click(related);
    expect(window.scrollTo).toHaveBeenLastCalledWith({
      top: 850,
      behavior: "smooth",
    });
    expect(related).toHaveAttribute("aria-current", "location");
    scrollToPosition(850);
    expect(related).toHaveAttribute("aria-current", "location");

    scrollToPosition(500);
    expect(specs).toHaveAttribute("aria-current", "location");
    fireEvent.click(overview);
    expect(overview).toHaveAttribute("aria-current", "location");
    expect(window.scrollTo).toHaveBeenLastCalledWith({
      top: 0,
      behavior: "smooth",
    });
  });

  it("resumes position tracking when the user interrupts the animation", () => {
    renderSections();
    const overview = screen.getByRole("button", { name: "Visão geral" });
    const related = screen.getByRole("button", { name: "Relacionados" });
    fireEvent.click(related);
    scrollToPosition(150);
    expect(related).toHaveAttribute("aria-current", "location");
    fireEvent.wheel(window);
    expect(overview).toHaveAttribute("aria-current", "location");
  });

  it("uses the preview offset and renders its alternate sticky position", () => {
    const { container } = renderSections(true);
    expect(container.firstElementChild).toHaveClass("top-0");
    fireEvent.click(screen.getByRole("button", { name: "Especificações" }));
    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 410,
      behavior: "smooth",
    });
  });
});
