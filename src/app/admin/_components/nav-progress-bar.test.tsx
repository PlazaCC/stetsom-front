import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/admin" } }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));
vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

import { NavProgressBar } from "./nav-progress-bar";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  pathname.current = "/admin";
});

function addLink(href: string, label: string) {
  const link = document.createElement("a");
  link.href = href;
  link.textContent = label;
  link.addEventListener("click", (event) => event.preventDefault());
  document.body.appendChild(link);
  return link;
}

describe("NavProgressBar", () => {
  it("starts for internal links and finishes after the route changes", () => {
    vi.useFakeTimers();
    const { rerender } = render(<NavProgressBar />);
    fireEvent.click(addLink("/admin/products", "Produtos"));
    expect(document.querySelector(".fixed.top-0")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(350));
    pathname.current = "/admin/products";
    rerender(<NavProgressBar />);
    act(() => vi.advanceTimersByTime(250));
    expect(document.querySelector(".fixed.top-0")).not.toBeInTheDocument();
  });

  it("ignores external, hash-only, and current-page links", () => {
    render(<NavProgressBar />);
    fireEvent.click(addLink("https://example.test", "External"));
    fireEvent.click(addLink("#details", "Anchor"));
    fireEvent.click(addLink("/", "Current"));
    expect(document.querySelector(".fixed.top-0")).not.toBeInTheDocument();
  });
});
