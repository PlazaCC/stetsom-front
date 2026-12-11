import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogCategoryBar } from "./catalog-category-bar";

vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: React.PropsWithChildren) => <>{children}</>,
  Tooltip: ({ children }: React.PropsWithChildren) => <>{children}</>,
  TooltipContent: ({ children }: React.PropsWithChildren) => <>{children}</>,
  TooltipTrigger: ({
    render,
    children,
  }: React.PropsWithChildren<{ render: React.ReactElement }>) =>
    React.cloneElement(render, {}, children),
}));
vi.mock("next/image", () => ({
  default: ({ src }: { src: string }) => (
    // next/image is replaced with an img for asset source assertions.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" />
  ),
}));

const categories = [
  { name: "Todas", slug: "todos" },
  { name: "Amplificadores", slug: "amplificadores", iconUrl: "/amp.svg" },
  { name: "Alto-falantes", slug: "alto-falantes", iconUrl: null },
];

describe("CatalogCategoryBar", () => {
  it("supports fallback and custom category icons and changes the selected category", () => {
    const onCategoryChange = vi.fn();
    render(
      <CatalogCategoryBar
        categories={categories}
        activeCategory="todos"
        onCategoryChange={onCategoryChange}
      />,
    );

    expect(screen.getByRole("button", { name: "Todas" })).toHaveClass(
      "border-brand",
    );
    expect(document.querySelector('img[src="/amp.svg"]')).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "Amplificadores" }));
    expect(onCategoryChange).toHaveBeenCalledWith("amplificadores");
  });

  it("disables category changes during loading", () => {
    const onCategoryChange = vi.fn();
    render(
      <CatalogCategoryBar
        categories={categories.slice(0, 1)}
        activeCategory="todos"
        onCategoryChange={onCategoryChange}
        disabled
      />,
    );

    const button = screen.getByRole("button", { name: "Todas" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onCategoryChange).not.toHaveBeenCalled();
  });
});
