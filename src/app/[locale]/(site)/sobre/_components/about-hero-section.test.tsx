import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({
    content,
    headingLevel,
  }: {
    content?: string;
    headingLevel?: number;
  }) =>
    React.createElement(
      `h${headingLevel ?? 2}`,
      { "data-content": content },
      content,
    ),
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/section-label", () => ({
  SectionLabel: ({ label }: { label: string }) => <span>{label}</span>,
}));
vi.mock("../../_components/editable-section", () => ({
  EditableSection: ({
    children,
    editable,
    target,
  }: React.PropsWithChildren<{ editable: boolean; target: string }>) => (
    <div data-editable={editable} data-target={target}>
      {children}
    </div>
  ),
}));
vi.mock("next/image", () => ({
  default: ({
    fill,
    sizes,
    priority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    sizes?: string;
    priority?: boolean;
  }) => (
    <span
      role="img"
      aria-label={props.alt}
      data-src={props.src}
      data-fill={String(fill)}
      data-sizes={sizes}
      data-priority={String(priority)}
    />
  ),
}));

import { AboutHeroSection } from "./about-hero-section";

describe("AboutHeroSection", () => {
  it("keeps the Portuguese brand phrase together and renders localized stats and image", () => {
    const { container } = render(
      <AboutHeroSection
        locale="pt-BR"
        editable
        section={{
          url: "/factory.webp",
          label: "Nossa história",
          title: "Mais força na potência",
          description: "Desde o início",
          foundedYear: "1989",
          stats: [
            { value: "35+", label: "anos" },
            { value: "100+", label: "países" },
          ],
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "data-content",
      "Mais força na potência",
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Mais força",
    );
    expect(screen.getByRole("img", { name: "Stetsom" })).toHaveAttribute(
      "data-src",
      "/factory.webp",
    );
    expect(screen.getByText("1989")).toBeInTheDocument();
    expect(screen.getByText("35", { exact: true })).toBeInTheDocument();
    expect(
      container.querySelector(
        '[data-editable="true"][data-target="section:hero"]',
      ),
    ).toBeInTheDocument();
  });

  it("uses the fallback year and omits optional image and empty statistics", () => {
    render(
      <AboutHeroSection
        locale="en-US"
        section={{
          title: "Power in action",
          stats: [{ value: "10", label: "years" }],
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Power in action",
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("1989")).toBeInTheDocument();
  });

  it("keeps the Portuguese brand phrase together across inline markup and HTML breaks", () => {
    const cases = [
      [
        "Força na <strong>potência</strong>",
        "Força na <strong>potência</strong>",
      ],
      ["Força na&nbsp;potência", "Força na potência"],
      ["Força na<br/>potência", "Força na potência"],
    ];

    for (const [title, expected] of cases) {
      const { unmount } = render(
        <AboutHeroSection locale="pt-BR" section={{ title }} />,
      );
      expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
        "data-content",
        expected,
      );
      unmount();
    }
  });

  it("leaves unrelated words and non-Portuguese titles unchanged", () => {
    const { rerender } = render(
      <AboutHeroSection
        locale="pt-BR"
        section={{ title: "banana potência" }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "data-content",
      "banana potência",
    );

    rerender(
      <AboutHeroSection
        locale="en-US"
        section={{ title: "Força na potência" }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute(
      "data-content",
      "Força na potência",
    );
  });
});
