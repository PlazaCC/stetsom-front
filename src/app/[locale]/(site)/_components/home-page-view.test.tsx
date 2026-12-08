import { render, screen } from "@testing-library/react";
import type React from "react";
import type { FaqItem, HeroBannerSlide, PageBlock } from "@/api/stetsom/model";
import type { NoveltyCategory } from "./build-novelties-by-category";
import { describe, expect, it, vi } from "vitest";
import { HomePageView } from "./home-page-view";

vi.mock("./editable-section", () => ({
  EditableSection: ({
    target,
    editable,
    children,
  }: React.PropsWithChildren<{ target: string; editable: boolean }>) => (
    <section
      role="region"
      data-target={target}
      data-editable={String(editable)}
    >
      {children}
    </section>
  ),
}));
vi.mock("./hero-carousel", () => ({
  default: ({ slides }: { slides: HeroBannerSlide[] }) => (
    <output aria-label="Banners carregados">{slides.length}</output>
  ),
}));
vi.mock("./featured-products", () => ({
  FeaturedProducts: ({ categories }: { categories: NoveltyCategory[] }) => (
    <output aria-label="Categorias em destaque">{categories.length}</output>
  ),
}));
vi.mock("./our-history", () => ({
  OurHistory: ({ section }: { section: Record<string, unknown> }) => (
    <output aria-label="Imagem da história">{String(section.image)}</output>
  ),
}));
vi.mock("./social-feed", () => ({
  SocialFeed: ({
    section,
  }: {
    section: { handle: string; profileImageUrl?: string; posts: unknown[] };
  }) => (
    <output aria-label="Perfil social">
      {section.handle}:{section.profileImageUrl}:{section.posts.length}
    </output>
  ),
}));
vi.mock("./faq-section", () => ({
  FaqSection: ({
    items,
    section,
  }: {
    items: FaqItem[];
    section: { title: string };
  }) => (
    <output aria-label="FAQ publicado">
      {section.title}:{items.length}
    </output>
  ),
}));

const block = (section_id: string, data: Record<string, unknown>): PageBlock =>
  ({
    block_id: section_id,
    section_id,
    type: "TEXT",
    data,
    order: 0,
  }) as PageBlock;

describe("HomePageView", () => {
  it("shows only configured sections and caps FAQ items in editable preview", () => {
    const data = {
      blocks: [
        block("history", { image_url: "/factory.webp" }),
        block("social", {
          handle: "@stetsom",
          profile_image_url: "/profile.webp",
          posts: [{ id: "one", media_url: "/post.webp", date: "2026-01-01" }],
        }),
        block("faq", { section: { title: "Dúvidas", maxItems: 1 } }),
      ],
      banners: [{ id: "banner" }] as HeroBannerSlide[],
      faqItems: [
        {
          id: "one",
          order: 0,
          q: "Pergunta 1",
          a: "Resposta 1",
          created_at: "",
          updated_at: "",
        },
        {
          id: "two",
          order: 1,
          q: "Pergunta 2",
          a: "Resposta 2",
          created_at: "",
          updated_at: "",
        },
      ],
      novelties: [
        {
          slug: "audio",
          name: "Áudio",
          spotlight: {
            id: "product-1",
            sku: null,
            slug: "product-1",
            available_locales: ["pt"],
            name: "Produto",
            category: "Áudio",
            line: null,
            thumbnail_url: null,
            highlight_url: null,
            status: "PUBLISHED",
            is_discontinued: false,
            is_export: false,
            highlighted_specs: [],
            variants: [],
          },
          grid: [],
        },
      ] as NoveltyCategory[],
    };

    render(
      <HomePageView
        data={data}
        analyticsContentId="cms-page:home-123"
        editable
      />,
    );

    expect(
      document.querySelector("[data-analytics-content-id]"),
    ).toHaveAttribute("data-analytics-content-id", "cms-page:home-123");
    expect(screen.getByLabelText("Banners carregados")).toHaveTextContent("1");
    expect(screen.getByLabelText("Categorias em destaque")).toHaveTextContent(
      "1",
    );
    expect(screen.getByLabelText("Imagem da história")).toHaveTextContent(
      "/factory.webp",
    );
    expect(screen.getByLabelText("Perfil social")).toHaveTextContent(
      "@stetsom:/profile.webp:1",
    );
    expect(screen.getByLabelText("FAQ publicado")).toHaveTextContent(
      "Dúvidas:1",
    );
    expect(screen.getAllByRole("region")).toHaveLength(4);
    expect(
      screen
        .getAllByRole("region")
        .every((region) => region.getAttribute("data-editable") === "true"),
    ).toBe(true);
  });

  it("omits hidden sections and uses the full FAQ when maxItems is zero", () => {
    render(
      <HomePageView
        data={{
          blocks: [
            block("history", { hidden: true, image_url: "/hidden.webp" }),
            block("social", { handle: "@hidden", hidden: true }),
            block("faq", { section: { maxItems: 0 } }),
          ],
          banners: [],
          faqItems: [
            {
              id: "one",
              order: 0,
              q: "Pergunta 1",
              a: "Resposta 1",
              created_at: "",
              updated_at: "",
            },
            {
              id: "two",
              order: 1,
              q: "Pergunta 2",
              a: "Resposta 2",
              created_at: "",
              updated_at: "",
            },
          ],
        }}
      />,
    );

    expect(screen.getByLabelText("Banners carregados")).toHaveTextContent("0");
    expect(
      screen.queryByLabelText("Categorias em destaque"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Imagem da história"),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Perfil social")).not.toBeInTheDocument();
    expect(screen.getByLabelText("FAQ publicado")).toHaveTextContent(":2");
    expect(screen.getAllByRole("region")).toHaveLength(2);
    expect(
      screen
        .getAllByRole("region")
        .every((region) => region.getAttribute("data-editable") === "false"),
    ).toBe(true);
  });

  it("omits FAQ sections hidden by the CMS", () => {
    render(
      <HomePageView
        data={{
          blocks: [block("faq", { hidden: true })],
          banners: [],
          faqItems: [],
        }}
      />,
    );

    expect(screen.queryByLabelText("FAQ publicado")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Banners carregados")).toBeInTheDocument();
  });
});
