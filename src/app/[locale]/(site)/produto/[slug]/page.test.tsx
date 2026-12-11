import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateMetadata, default as ProductPage } from "./page";

const mocks = vi.hoisted(() => ({
  locale: "pt-BR",
  draft: false,
  publicProduct: vi.fn(),
  previewProduct: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
  capture: vi.fn(),
  getTranslations: vi.fn(async () => (key: string) => key),
  alternates: vi.fn(() => ({ canonical: "/produto/amplificador" })),
  pathname: vi.fn(() => "/pt/produto/novo-slug"),
}));

vi.mock("@/api/stetsom/server/products-public/products-public", () => ({
  getApiProductsSlug: mocks.publicProduct,
}));
vi.mock("@/api/stetsom/server/products/products", () => ({
  getApiProductsPreviewSlug: mocks.previewProduct,
}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => mocks.locale,
  getTranslations: mocks.getTranslations,
}));
vi.mock("next/headers", () => ({
  draftMode: async () => ({ isEnabled: mocks.draft }),
}));
vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
  permanentRedirect: mocks.redirect,
}));
vi.mock("@/i18n/metadata", () => ({
  buildLocalizedAlternates: mocks.alternates,
}));
vi.mock("@/i18n/navigation", () => ({ getPathname: mocks.pathname }));
vi.mock("@sentry/nextjs", () => ({ captureException: mocks.capture }));
vi.mock("./_components/product-detail-view", () => ({
  ProductDetailView: ({
    data,
  }: {
    data: { product: { slug: string }; line: unknown };
  }) => (
    <div data-testid="product-detail">
      {data.product.slug}:{String(data.line !== null)}
    </div>
  ),
}));
vi.mock("./_components/preview-banner", () => ({
  PreviewBanner: () => <div>Pré-visualização</div>,
}));

const payload = {
  product: {
    slug: "amplificador",
    name: "Amplificador",
    is_discontinued: true,
    description: "<p>Som&nbsp;alto &amp; claro</p>",
    available_locales: ["pt", "en", "invalid"],
    line_id: "line-1",
  },
  category: { lines: [{ line_id: "line-1", name: "Linha" }] },
  relatedProducts: [],
} as never;

beforeEach(() => {
  mocks.locale = "pt-BR";
  mocks.draft = false;
  for (const mock of [
    mocks.publicProduct,
    mocks.previewProduct,
    mocks.capture,
    mocks.alternates,
    mocks.pathname,
  ])
    mock.mockReset();
  mocks.publicProduct.mockResolvedValue(payload);
  mocks.previewProduct.mockResolvedValue(payload);
});

describe("product route", () => {
  it("builds localized metadata from available locales and plain text", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "amplificador" }),
      searchParams: Promise.resolve({}),
    });
    expect(metadata).toMatchObject({
      title: "Amplificador",
      description: "Som alto & claro",
      alternates: { canonical: "/produto/amplificador" },
    });
    expect(mocks.alternates).toHaveBeenCalledWith(
      "pt-BR",
      expect.any(Function),
      ["pt", "en"],
    );
  });

  it("renders a discontinued product through the public route", async () => {
    const view = await ProductPage({
      params: Promise.resolve({ slug: "amplificador" }),
      searchParams: Promise.resolve({}),
    });
    expect(mocks.publicProduct).toHaveBeenCalledWith("amplificador", {
      locale: "pt",
    });
    expect(view).toHaveProperty(
      "props.children.1.props.data.line",
      expect.objectContaining({ line_id: "line-1" }),
    );
    expect(view).toHaveProperty(
      "props.children.1.props.data.product.is_discontinued",
      true,
    );
  });

  it("uses the preview API when the preview query or draft mode is enabled", async () => {
    await ProductPage({
      params: Promise.resolve({ slug: "amplificador" }),
      searchParams: Promise.resolve({ preview: "true" }),
    });
    expect(mocks.previewProduct).toHaveBeenCalledWith("amplificador", {
      locale: "pt",
    });
    mocks.previewProduct.mockClear();
    mocks.draft = true;
    await ProductPage({
      params: Promise.resolve({ slug: "amplificador" }),
      searchParams: Promise.resolve({}),
    });
    expect(mocks.previewProduct).toHaveBeenCalledOnce();
  });

  it("uses not-found for missing products and reports temporary API failures", async () => {
    mocks.publicProduct
      .mockRejectedValueOnce({ status: 404 })
      .mockRejectedValueOnce(new Error("offline"));
    await expect(
      ProductPage({
        params: Promise.resolve({ slug: "missing" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    const unavailable = await ProductPage({
      params: Promise.resolve({ slug: "offline" }),
      searchParams: Promise.resolve({}),
    });
    expect(mocks.capture).toHaveBeenCalledWith(
      expect.objectContaining({ message: "offline" }),
    );
    expect(unavailable).toHaveProperty(
      "props.children.0.props.children",
      "unavailableTitle",
    );
  });

  it("redirects legacy slugs permanently", async () => {
    await expect(
      ProductPage({
        params: Promise.resolve({ slug: "old-slug" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_REDIRECT:/pt/produto/novo-slug");
    expect(mocks.pathname).toHaveBeenCalled();
  });
});
