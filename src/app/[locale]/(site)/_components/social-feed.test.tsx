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
          profileImageUrl: "/profile.webp",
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

  it("renders manual image posts, profile details, captions, and calendar dates", () => {
    render(
      <SocialFeed
        section={{
          handle: "@stetsom",
          profileImageUrl: "/profile.webp",
          title: "Acompanhe",
          ctaHref: "#",
          ctaLabel: "Ver mais",
          posts: [
            {
              id: "image",
              media_url: "/post.webp",
              permalink: "https://instagram.test/post",
              caption: "Lançamento",
              date: "2026-01-01",
            },
            {
              id: "video",
              media_url: "/second.webp",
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
    expect(screen.getAllByText("@stetsom", { selector: "span" })).toHaveLength(
      2,
    );
    expect(document.querySelector("time")).toHaveAttribute(
      "dateTime",
      "2026-01-01",
    );
    expect(document.querySelector("time")).toHaveTextContent(/Jan|jan/i);
    expect(
      document.querySelector('img[src="/profile.webp"]'),
    ).toBeInTheDocument();
    expect(document.querySelector("video")).not.toBeInTheDocument();
  });
});
