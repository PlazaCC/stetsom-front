import { describe, expect, it } from "vitest";
import type { PageBlock } from "@/api/stetsom/model";
import type { ProductCardItem } from "@/api/stetsom/model";
import { buildPagePreviewModel } from "./build-page-preview-model";

const block = (section_id: string, data: Record<string, unknown>): PageBlock =>
  ({
    block_id: section_id,
    section_id,
    type: "IMAGE",
    data,
    order: 0,
  }) as PageBlock;

const product = (
  id: string,
  category_id: string,
): ProductCardItem & { category_id: string } => ({
  id,
  category_id,
  sku: null,
  slug: id,
  available_locales: ["pt"],
  name: id,
  category: "Categoria",
  line: null,
  thumbnail_url: null,
  highlight_url: "/default.png",
  status: "PUBLISHED",
  is_discontinued: false,
  is_export: false,
  highlighted_specs: [],
  variants: [],
});

const category = {
  id: "category-1",
  name: "Categoria",
  slug: "categoria",
  all_products_cover_url: null,
  lines: [],
  order: 0,
  created_at: "",
  updated_at: "",
  localized_slugs: { pt: "categoria" },
};

describe("buildPagePreviewModel", () => {
  it("resolves translatable fields and nested list values to the preview locale", () => {
    const model = buildPagePreviewModel(
      "about",
      [
        block("hero", {
          title: { pt: "Nossa história", en: "Our story" },
          stats: [{ value: "35+", label: { pt: "Anos", en: "Years" } }],
          milestones: ["Potência", "Qualidade"],
        }),
      ],
      [],
      [],
      [],
    );

    expect(model?.pageId).toBe("about");
    expect(model?.data.blocks[0]?.data).toMatchObject({
      title: "Nossa história",
      stats: [{ value: "35+", label: "Anos" }],
      milestones: ["Potência", "Qualidade"],
    });
  });

  it("resolves manual social post captions for the live preview", () => {
    const model = buildPagePreviewModel(
      "home",
      [
        block("social", {
          title: { pt: "Admin", en: "Admin" },
          posts: [
            {
              id: "post-1",
              media_url: "/post.webp",
              permalink: "https://instagram.com/p/post-1",
              caption: { pt: "Publicação", en: "Post" },
              date: "2026-12-08",
            },
          ],
        }),
      ],
      [],
      [],
      [],
      [
        block("social", {
          title: { pt: "Público" },
        }),
      ],
    );

    const social = model?.data.blocks.find(
      (item) => item.section_id === "social",
    );
    expect(social?.data).toMatchObject({
      title: "Admin",
      posts: [
        {
          media_url: "/post.webp",
          caption: "Publicação",
          date: "2026-12-08",
        },
      ],
    });
  });

  it("returns null for unsupported pages", () => {
    expect(buildPagePreviewModel("unknown", [], [], [], [])).toBeNull();
  });

  it("builds manual and recent home tabs, applying translated cover picks and hiding empty tabs", () => {
    const featuredBlock = {
      block_id: "featured",
      section_id: "featured",
      type: "CARDS",
      order: 0,
      available_locales: ["pt"],
      data: {
        show_novelties_tab: false,
        tabs: [
          {
            category_id: "category-1",
            mode: "manual",
            product_ids: ["chosen"],
            covers: [{ product_id: "chosen", cover_library_id: "cover-1" }],
          },
          {
            category_id: "missing",
            mode: "manual",
            product_ids: ["no-product"],
          },
        ],
      },
    } as PageBlock;

    const model = buildPagePreviewModel(
      "home",
      [featuredBlock],
      [],
      [],
      [],
      undefined,
      undefined,
      [category],
      [product("recent-1", "category-1")],
      undefined,
      { "category-1": [product("chosen", "category-1")] },
      { "cover-1": "/custom-cover.png" },
      [product("chosen", "category-1")],
    );

    expect(model?.pageId).toBe("home");
    if (model?.pageId !== "home") return;
    const novelties = model.data.novelties ?? [];
    expect(novelties).toHaveLength(1);
    expect(novelties[0]).toMatchObject({
      slug: "categoria",
      spotlight: { id: "chosen", highlight_url: "/custom-cover.png" },
      grid: [],
    });
  });

  it("uses recent and category candidates when manual picks are unavailable", () => {
    const featuredBlock = block("featured", {
      show_novelties_tab: true,
      tabs: [
        {
          category_id: "category-1",
          mode: "manual",
          product_ids: ["candidate"],
        },
        {
          category_id: "hidden",
          mode: "manual",
          hidden: true,
          product_ids: ["candidate"],
        },
      ],
    });

    const model = buildPagePreviewModel(
      "home",
      [featuredBlock],
      [],
      [],
      [],
      undefined,
      undefined,
      [category],
      [product("recent", "category-1")],
      undefined,
      { "category-1": [product("candidate", "category-1")] },
    );

    expect(model?.pageId).toBe("home");
    if (model?.pageId !== "home") return;
    expect(model.data.novelties).toMatchObject([
      { slug: "novidades", spotlight: { id: "recent" } },
      {
        slug: "categoria",
        spotlight: { id: "candidate", highlight_url: "/default.png" },
      },
    ]);
  });

  it("filters manual picks by category and falls back to available candidates", () => {
    const model = buildPagePreviewModel(
      "home",
      [
        block("featured", {
          tabs: [
            {
              category_id: "category-1",
              mode: "manual",
              product_ids: ["wrong-category", "available", "missing"],
              covers: [
                { product_id: "available", cover_library_id: "missing-cover" },
              ],
            },
          ],
        }),
      ],
      [],
      [],
      [],
      undefined,
      undefined,
      [category],
      [],
      undefined,
      { "category-1": [product("available", "category-1")] },
      {},
      [product("wrong-category", "category-2")],
    );

    expect(model?.pageId).toBe("home");
    if (model?.pageId !== "home") return;
    expect(model.data.novelties).toEqual([
      {
        slug: "categoria",
        name: "Categoria",
        spotlight: product("available", "category-1"),
        grid: [],
      },
    ]);
  });

  it("provides empty FAQ and download defaults for support previews", () => {
    const serviceCenter = {
      id: "center-1",
      name: "Centro",
    } as unknown as Parameters<typeof buildPagePreviewModel>[3][number];
    const department = {
      id: "department-1",
      name: "Atendimento",
    } as unknown as Parameters<typeof buildPagePreviewModel>[4][number];
    const model = buildPagePreviewModel(
      "support",
      [],
      [],
      [serviceCenter],
      [department],
    );

    expect(model).toMatchObject({
      pageId: "support",
      data: {
        serviceCenters: [serviceCenter],
        departments: [department],
        faqItems: [],
        warrantyHref: undefined,
        downloadCategories: [],
        downloads: [],
        downloadsPage: 1,
        downloadsTotal: 0,
        downloadsTotalPages: 0,
        downloadsQuery: "",
      },
    });
  });
});
