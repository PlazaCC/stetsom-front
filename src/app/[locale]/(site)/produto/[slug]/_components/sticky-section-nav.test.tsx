import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const motion = vi.hoisted(() => ({ scrollY: 0 }));
vi.mock("motion/react", () => ({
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

describe("StickySectionNav", () => {
  beforeEach(() => {
    motion.scrollY = 0;
    Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  it("tracks the active section and scrolls to the top or the selected anchor", () => {
    const section = document.createElement("section");
    section.id = "specifications";
    document.body.append(section);
    const related = document.createElement("section");
    related.id = "related";
    document.body.append(related);
    Object.defineProperty(section, "offsetTop", {
      configurable: true,
      value: 500,
    });
    Object.defineProperty(related, "offsetTop", {
      configurable: true,
      value: 700,
    });
    section.getBoundingClientRect = () => ({ top: 450 }) as DOMRect;
    related.getBoundingClientRect = () => ({ top: 650 }) as DOMRect;
    const { container } = render(<StickySectionNav />);
    fireEvent.click(screen.getByRole("button", { name: "Especificações" }));
    expect(window.scrollTo).toHaveBeenLastCalledWith({
      top: 370,
      behavior: "smooth",
    });
    expect(container.querySelector(".text-brand-dark")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Relacionados" }));
    expect(window.scrollTo).toHaveBeenCalledTimes(2);

    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 600,
    });
    act(() => window.dispatchEvent(new Event("scroll")));
    expect(
      screen.getByRole("button", { name: "Relacionados" }).querySelector("div"),
    ).toBeInTheDocument();
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 100,
    });
    act(() => window.dispatchEvent(new Event("scroll")));
    expect(
      screen.getByRole("button", { name: "Visão geral" }).querySelector("div"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Visão geral" }));
    expect(window.scrollTo).toHaveBeenLastCalledWith({
      top: 0,
      behavior: "smooth",
    });
    section.remove();
    related.remove();
  });

  it("uses the preview offset and renders its alternate sticky position", () => {
    const section = document.createElement("section");
    section.id = "related";
    document.body.append(section);
    section.getBoundingClientRect = () => ({ top: 300 }) as DOMRect;
    const { container } = render(<StickySectionNav previewMode />);
    expect(container.firstElementChild).toHaveClass("top-0");
    fireEvent.click(screen.getByRole("button", { name: "Relacionados" }));
    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 300,
      behavior: "smooth",
    });
    section.remove();
  });
});
