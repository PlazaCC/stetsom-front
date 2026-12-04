import { render, screen } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";
import { SocialFeed } from "./social-feed";

vi.mock("next-intl", () => ({
  useLocale: () => "pt-BR",
  useTranslations: () => (key: string) => key,
}));
vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    style,
  }: {
    src: string;
    alt: string;
    style?: React.CSSProperties;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} style={style} />
  ),
}));
vi.mock("swiper/react", () => ({
  Swiper: ({ children }: React.PropsWithChildren) => (
    <div data-testid="social-slider">{children}</div>
  ),
  SwiperSlide: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/section-label", () => ({
  SectionLabel: ({
    label,
    title,
    subtitle,
    rich,
  }: {
    label: string;
    title: string;
    subtitle?: string;
    rich: boolean;
  }) => (
    <div data-rich={String(rich)}>
      <p>{label}</p>
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  ),
}));
vi.mock("@/components/ui/public-empty-state", () => ({
  PublicEmptyState: ({
    title,
    description,
  }: {
    title: string;
    description: string;
  }) => (
    <div role="status">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  ),
}));

describe("SocialFeed", () => {
  it("shows an empty state while keeping the CTA and section heading", () => {
    render(
      <SocialFeed
        rich
        section={{
          handle: "@stetsom",
          title: "Acompanhe",
          subtitle: "Novidades",
          ctaHref: "/instagram",
          ctaLabel: "Ver perfil",
          posts: [],
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Acompanhe" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Novidades")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver perfil ›" })).toHaveAttribute(
      "href",
      "/instagram",
    );
    expect(
      screen.getByRole("heading", { name: "emptyTitle" }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("social-slider")).not.toBeInTheDocument();
  });

  it("renders image and video posts with safe fallbacks and optional captions", () => {
    render(
      <SocialFeed
        section={{
          handle: "@stetsom",
          title: "Acompanhe",
          ctaHref: "#",
          ctaLabel: "Ver mais",
          posts: [
            {
              id: "image",
              image: "/fallback.webp",
              media_url: "/post.webp",
              permalink: "https://instagram.test/post",
              caption: "Lançamento",
              username: "stetsom",
              timestamp: "2026-01-01T12:00:00.000Z",
              opacity: 0.5,
            },
            {
              id: "video",
              image: "/video-poster.webp",
              media_type: "VIDEO",
              media_url: "/clip.mp4",
            },
            {
              id: "fallback",
              image: "/image-fallback.webp",
            },
          ],
        }}
      />,
    );

    expect(screen.getByTestId("social-slider")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Lançamento/ })).toHaveAttribute(
      "href",
      "https://instagram.test/post",
    );
    expect(screen.getByRole("img", { name: "Lançamento" })).toHaveAttribute(
      "src",
      "/post.webp",
    );
    expect(screen.getByRole("img", { name: "Lançamento" })).toHaveStyle({
      opacity: "0.5",
    });
    expect(screen.getByText("@stetsom", { selector: "p" })).toBeInTheDocument();
    expect(document.querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-01-01T12:00:00.000Z",
    );
    expect(document.querySelector("video")).toHaveAttribute("src", "/clip.mp4");
    expect(screen.getAllByRole("link").at(-1)).toHaveAttribute("href", "#");
    expect(
      document.querySelector('img[src="/image-fallback.webp"]'),
    ).toBeInTheDocument();
    expect(
      screen.getByText("@stetsom", { selector: "span" }),
    ).toBeInTheDocument();
  });
});
