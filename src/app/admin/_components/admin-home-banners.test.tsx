import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getActiveBanners: vi.fn(),
}));

vi.mock("@/api/stetsom", () => ({
  useGetApiBannersActive: (params: { locale: string }) =>
    mocks.getActiveBanners(params),
}));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { AdminHomeBanners } from "./admin-home-banners";

const portugueseSlides = [
  {
    id: "banner-1",
    desktop_image_url: "/banner-1.webp",
    title: "Campanha em português",
    order: 0,
  },
  {
    id: "banner-2",
    desktop_image_url: "/banner-2.webp",
    title: "Lançamento em português",
    order: 1,
  },
];

const englishSlides = [
  {
    id: "banner-en",
    desktop_image_url: "/banner-en.webp",
    title: "English campaign",
    order: 0,
  },
];

describe("AdminHomeBanners", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.getActiveBanners.mockImplementation(
      ({ locale }: { locale: string }) => {
        const items = locale === "en" ? englishSlides : portugueseSlides;
        return {
          isLoading: false,
          isError: false,
          data: { items, total: items.length },
        };
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("shows active banners without making the preview image clickable", () => {
    render(<AdminHomeBanners />);

    const image = screen.getByRole("img", { name: "Campanha em português" });
    expect(image).toHaveAttribute("src", "/banner-1.webp");
    expect(image.closest("a")).toBeNull();
    expect(
      screen.getByRole("link", { name: /Ver todos os banners/ }),
    ).toHaveAttribute("href", "/painel-web/banners");
  });

  it("offers one action when the locale has no active banners", () => {
    mocks.getActiveBanners.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [], total: 0 },
    });
    render(<AdminHomeBanners />);

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Gerenciar banners" }),
    ).toHaveAttribute("href", "/painel-web/banners");
  });

  it("keeps loading while the initial banner query is paused", () => {
    mocks.getActiveBanners.mockReturnValue({
      isPending: true,
      isLoading: false,
      isError: false,
      data: undefined,
      fetchStatus: "paused",
    });
    const { rerender } = render(<AdminHomeBanners />);

    expect(
      screen.getByRole("status", { name: "Carregando banners" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Nenhum banner ativo neste idioma"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Gerenciar banners" }),
    ).not.toBeInTheDocument();

    mocks.getActiveBanners.mockReturnValue({
      isPending: false,
      isLoading: false,
      isError: false,
      data: { items: portugueseSlides, total: portugueseSlides.length },
    });
    rerender(<AdminHomeBanners />);

    expect(
      screen.getByRole("img", { name: "Campanha em português" }),
    ).toHaveAttribute("src", "/banner-1.webp");
  });

  it("advances with the controls and autoplay", () => {
    render(<AdminHomeBanners />);

    fireEvent.click(screen.getByRole("button", { name: "Próximo banner" }));
    expect(
      screen.getByRole("img", { name: "Lançamento em português" }),
    ).toHaveAttribute("src", "/banner-2.webp");

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(
      screen.getByRole("img", { name: "Campanha em português" }),
    ).toHaveAttribute("src", "/banner-1.webp");
  });

  it("loads the selected locale and starts at its first active banner", () => {
    render(<AdminHomeBanners />);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Idioma dos banners" }),
      {
        target: { value: "en" },
      },
    );

    expect(mocks.getActiveBanners).toHaveBeenLastCalledWith({ locale: "en" });
    expect(
      screen.getByRole("img", { name: "English campaign" }),
    ).toHaveAttribute("src", "/banner-en.webp");
    expect(screen.getByText("1 de 1 banners ativos")).toBeInTheDocument();
  });
});
