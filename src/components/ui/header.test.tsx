import { act, fireEvent, render, screen, within } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const motionState = vi.hoisted(() => ({
  scrollHandler: (value: number) => {
    void value;
  },
  pathname: "/",
}));

vi.mock("motion/react", () => {
  const element = (tag: string) => ({
    render: ({
      animate,
      initial,
      children,
      ...props
    }: React.PropsWithChildren<
      Record<string, unknown> & {
        animate?: { backgroundColor?: string };
        initial?: unknown;
      }
    >) => {
      void initial;
      return React.createElement(
        tag,
        { ...props, "data-background": animate?.backgroundColor },
        children,
      );
    },
  });
  return {
    motion: { header: element("header").render, div: element("div").render },
    AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
    useMotionValueEvent: (
      scrollValue: unknown,
      event: string,
      callback: (value: number) => void,
    ) => {
      void scrollValue;
      void event;
      motionState.scrollHandler = callback;
    },
    useReducedMotion: () => false,
    useScroll: () => ({ scrollY: {} }),
  };
});
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) =>
    ({
      openMenu: "Abrir menu",
      openSearch: "Abrir busca",
      products: "Produtos",
      about: "Sobre",
      support: "Suporte",
      whatsapp: "Fale conosco",
    })[key] ?? key,
}));
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => motionState.pathname,
  Link: ({
    href,
    children,
    onClick,
    ...props
  }: React.PropsWithChildren<{
    href: string | { pathname: string };
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
    [key: string]: unknown;
  }>) => (
    <a
      href={typeof href === "string" ? href : href.pathname}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
      {...props}
    >
      {children}
    </a>
  ),
}));
vi.mock("./container", () => ({
  Container: ({
    children,
  }: React.PropsWithChildren<{ className?: string }>) => <div>{children}</div>,
}));
vi.mock("./header/header-search", () => ({
  HeaderSearch: ({
    variant,
    onNavigate,
  }: {
    variant: string;
    onNavigate?: () => void;
  }) => (
    <div data-search={variant}>
      <input aria-label={`Busca ${variant}`} />
      <button onClick={onNavigate}>Abrir resultado</button>
    </div>
  ),
}));
vi.mock("./language-switcher", () => ({
  LanguageSwitcher: ({ variant }: { variant: string }) => (
    <span>Idioma {variant}</span>
  ),
}));
vi.mock("./logo", () => ({
  Logo: ({ src }: { src: string }) => (
    <span role="img" aria-label="Stetsom" data-src={src} />
  ),
}));
vi.mock("./whatsapp-icon", () => ({
  WhatsAppIcon: () => <span>WhatsApp</span>,
}));

import { Header } from "./header";

describe("Header mobile navigation", () => {
  beforeEach(() => {
    motionState.pathname = "/";
    vi.useFakeTimers();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("opens the menu, locks body scroll, closes on Escape and handles scroll styling", () => {
    render(<Header whatsapp="+55 (18) 99999-1234" />);
    const bar = document.querySelector("header[data-background]")!;
    expect(bar).toHaveAttribute("data-background", "rgba(255, 255, 255, 0)");
    act(() => motionState.scrollHandler(20));
    expect(bar).toHaveAttribute("data-background", "rgba(255, 255, 255, 1)");

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    expect(
      screen.getByRole("dialog", { name: "Abrir menu" }),
    ).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByText("Fale conosco").closest("a")).toHaveAttribute(
      "href",
      "https://wa.me/5518999991234",
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("switches between search and menu and closes when a mobile link is chosen", () => {
    motionState.pathname = "/produtos/audio";
    render(<Header whatsapp=" () + -" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir busca" }));
    expect(
      screen.getByRole("dialog", { name: "Abrir busca" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Busca mobile" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    expect(
      screen.getByRole("dialog", { name: "Abrir menu" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Fale conosco")).not.toBeInTheDocument();
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Abrir menu" })).getByRole(
        "link",
        { name: "Produtos" },
      ),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));
    fireEvent.click(document.querySelector(".fixed.inset-0")!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
