import { render, screen } from "@testing-library/react";
import type React from "react";
import type { HeroBannerSlide } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";
import HeroCarousel from "./hero-carousel";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: { index?: number }) =>
    values?.index ? `${key} ${values.index}` : key,
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // next/image is replaced with an img for accessible source assertions.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.PropsWithChildren<{ href: string | object }>) => (
    <a href={typeof href === "string" ? href : "/produto/p1"} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content: string }) => <h2>{content}</h2>,
}));
vi.mock("swiper/react", () => ({
  Swiper: ({
    children,
    autoplay,
    loop,
  }: React.PropsWithChildren<{ autoplay: unknown; loop: boolean }>) => (
    <div
      data-testid="swiper"
      data-autoplay={String(Boolean(autoplay))}
      data-loop={String(loop)}
    >
      {children}
    </div>
  ),
  SwiperSlide: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("swiper/modules", () => ({
  A11y: "a11y",
  Autoplay: "autoplay",
  Pagination: "pagination",
}));

const slide = (overrides: Partial<HeroBannerSlide> = {}) =>
  ({
    id: "slide-1",
    desktop_image_url: "/desktop.webp",
    mobile_image_url: null,
    label: null,
    title: null,
    product_slug: null,
    link_url: null,
    ...overrides,
  }) as HeroBannerSlide;

describe("HeroCarousel", () => {
  it("shows the translated fallback when there are no active slides", () => {
    render(<HeroCarousel slides={[]} />);

    expect(
      screen.getByRole("region", { name: "bannerLabel" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "fallbackTitle" }),
    ).toBeInTheDocument();
    expect(screen.getByText("fallbackDescription")).toBeInTheDocument();
    expect(screen.queryByTestId("swiper")).not.toBeInTheDocument();
  });

  it("renders a single unlinked banner without autoplay and uses its desktop image on mobile", () => {
    render(
      <HeroCarousel
        slides={[slide({ label: "Oferta", title: "Amplificador" })]}
      />,
    );

    expect(screen.getByTestId("swiper")).toHaveAttribute(
      "data-autoplay",
      "false",
    );
    expect(screen.getByTestId("swiper")).toHaveAttribute("data-loop", "false");
    expect(
      screen.getAllByRole("img", { name: "Banner Stetsom" })[0],
    ).toHaveAttribute("src", "/desktop.webp");
    expect(
      screen.getByRole("heading", { name: "Amplificador" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Oferta")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("loops multiple banners and resolves product, external and unlinked destinations", () => {
    render(
      <HeroCarousel
        slides={[
          slide({ product_slug: "p1" }),
          slide({
            id: "slide-2",
            mobile_image_url: "/mobile.webp",
            link_url: "https://example.test",
          }),
          slide({ id: "slide-3" }),
        ]}
      />,
    );

    expect(screen.getByTestId("swiper")).toHaveAttribute(
      "data-autoplay",
      "true",
    );
    expect(screen.getByTestId("swiper")).toHaveAttribute("data-loop", "true");
    expect(screen.getByRole("link", { name: "openBanner 1" })).toHaveAttribute(
      "href",
      "/produto/p1",
    );
    expect(screen.getByRole("link", { name: "openBanner 2" })).toHaveAttribute(
      "href",
      "https://example.test",
    );
    expect(
      screen.getAllByRole("img", { name: "Banner Stetsom" })[2],
    ).toHaveAttribute("src", "/mobile.webp");
    expect(
      screen.queryByRole("link", { name: "openBanner 3" }),
    ).not.toBeInTheDocument();
  });
});
