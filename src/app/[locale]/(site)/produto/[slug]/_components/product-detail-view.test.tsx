import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ProductDetailViewData } from "./product-detail-view";

const mocks = vi.hoisted(() => ({ recordSiteEvent: vi.fn() }));
vi.mock("@/lib/analytics", () => ({
  recordSiteEvent: mocks.recordSiteEvent,
}));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    children,
    href,
    ...props
  }: React.PropsWithChildren<{ href: unknown }>) => (
    <a href={JSON.stringify(href)} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/breadcrumb", () => ({
  Breadcrumb: ({ items }: { items: { label: string }[] }) => (
    <nav>{items.map((item) => item.label).join(" / ")}</nav>
  ),
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: React.PropsWithChildren) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({ render }: { render: React.ReactElement }) => render,
  DropdownMenuItem: ({
    children,
    render,
  }: React.PropsWithChildren<{ render?: React.ReactElement }>) =>
    render ? (
      <div>{React.cloneElement(render, {}, children)}</div>
    ) : (
      <div>{children}</div>
    ),
}));
vi.mock("next/image", () => ({
  default: ({
    fill,
    priority,
    sizes,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    priority?: boolean;
    sizes?: string;
  }) => (
    <span
      role="img"
      aria-label={props.alt}
      data-src={props.src}
      data-fill={String(fill)}
      data-priority={String(priority)}
      data-sizes={sizes}
    />
  ),
}));
vi.mock("./block-renderer", () => ({
  BlockRenderer: ({
    block,
    editable,
  }: {
    block: { block_id: string };
    editable: boolean;
  }) => (
    <div data-testid="block">
      {block.block_id}:{String(editable)}
    </div>
  ),
}));
vi.mock("./product-lightbox", () => ({
  ProductLightbox: ({
    images,
    index,
    onIndexChange,
    onClose,
  }: {
    images: string[];
    index: number;
    onIndexChange: (value: number) => void;
    onClose: () => void;
  }) => (
    <div role="dialog">
      {images[index]}
      <button onClick={() => onIndexChange((index + 1) % images.length)}>
        Próxima imagem
      </button>
      <button onClick={onClose}>Fechar imagem</button>
    </div>
  ),
}));
vi.mock("./specs-table", () => ({
  SpecsTable: () => <div>Especificações</div>,
}));
vi.mock("./sticky-section-nav", () => ({
  StickySectionNav: ({ previewMode }: { previewMode: boolean }) => (
    <div>Nav:{String(previewMode)}</div>
  ),
}));

import { ProductDetailView } from "./product-detail-view";

const baseData: ProductDetailViewData = {
  product: {
    slug: "amplificador-x",
    name: "Amplificador X",
    description: "Som &amp; potência",
    images: [
      {
        image_id: "one",
        library_id: "lib-one",
        image_url: "/one.webp",
        order: 1,
        is_highlight: false,
        created_at: "2026-01-01",
      },
      {
        image_id: "zero",
        library_id: "lib-zero",
        image_url: "/zero.webp",
        order: 0,
        is_highlight: false,
        created_at: "2026-01-01",
      },
    ],
    variants: [],
    page_blocks: [],
    files: [],
    highlight_attributes: [],
  },
  category: { name: "Amplificadores", slug: "amplificadores" },
  relatedProducts: [],
};

describe("ProductDetailView", () => {
  it("records product file IDs, languages and application-link destinations", () => {
    const data: ProductDetailViewData = {
      ...baseData,
      product: {
        ...baseData.product,
        id: "product-id",
        files: [
          {
            file_id: "manual-id",
            type: "MANUAL",
            locale: "en",
            is_active: true,
            file_url: "/manual.pdf",
          } as never,
        ],
        app_store_url: "https://apps.example/ios",
        play_store_url: "https://apps.example/android",
      },
    };
    render(<ProductDetailView data={data} />);

    fireEvent.click(screen.getByRole("link", { name: "manual" }));
    fireEvent.click(screen.getByRole("button", { name: /downloadApp/ }));
    fireEvent.click(screen.getByRole("link", { name: "downloadIos" }));

    expect(mocks.recordSiteEvent).toHaveBeenCalledWith(
      "material_download",
      expect.objectContaining({
        materialId: "manual-id",
        materialLocale: "en",
        productId: "product-id",
        source: "product-detail",
      }),
    );
    expect(mocks.recordSiteEvent).toHaveBeenCalledWith(
      "content_click",
      expect.objectContaining({
        elementId: "product-app-ios",
        destination: "apps.example",
        productId: "product-id",
      }),
    );
  });

  it("renders the public detail, sorted gallery, breadcrumb and empty states", () => {
    render(<ProductDetailView data={baseData} />);
    expect(screen.queryByText("discontinued")).not.toBeInTheDocument();
    expect(screen.getByRole("navigation")).toHaveTextContent(
      "Amplificadores / Amplificador X",
    );
    expect(screen.getByText("Som & potência")).toBeInTheDocument();
    expect(screen.getByText("noSpecs")).toBeInTheDocument();
    expect(screen.getByText("noRelated")).toBeInTheDocument();
    const thumbnails = screen.getAllByRole("button", { name: /thumbnail/ });
    expect(thumbnails[0]).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(thumbnails[1]!);
    expect(thumbnails[1]).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(
      screen.getByRole("button", { name: "Ampliar imagem: Amplificador X" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("/one.webp");
    fireEvent.click(screen.getByRole("button", { name: "Próxima imagem" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("/zero.webp");
    fireEvent.click(screen.getByRole("button", { name: "Fechar imagem" }));
  });

  it("shows the discontinued badge in the gallery and keeps the product detail available", () => {
    render(
      <ProductDetailView
        data={{
          ...baseData,
          product: { ...baseData.product, is_discontinued: true, images: [] },
        }}
      />,
    );
    expect(screen.getByText("discontinued")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Amplificador X" }),
    ).toBeVisible();
    expect(screen.getByText("noSpecs")).toBeInTheDocument();
  });

  it("renders preview editing markers, product blocks, active downloads and app links", () => {
    const data: ProductDetailViewData = {
      ...baseData,
      product: {
        ...baseData.product,
        description: null,
        page_blocks: [{ block_id: "intro", order: 0 } as never],
        files: [
          {
            file_id: "manual",
            type: "MANUAL",
            is_active: true,
            file_url: "/manual.pdf",
          } as never,
          {
            file_id: "photos",
            type: "IMAGE_PACK",
            is_active: false,
            file_url: "/photos.zip",
          } as never,
          {
            file_id: "cert",
            type: "CERTIFICATE",
            is_active: true,
            file_url: "/cert.pdf",
            filename: "Certificado",
            version: 2,
          } as never,
        ],
        app_store_url: " https://apps.example/ios ",
        play_store_url: "https://apps.example/android",
      },
      line: { name: "Linha X", slug: "linha-x" },
      relatedProducts: [
        { id: "related", slug: "relacionado", name: "Relacionado" } as never,
      ],
    };
    const { container } = render(
      <ProductDetailView data={data} previewMode editable />,
    );
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.getByText("Nav:true")).toBeInTheDocument();
    expect(screen.getByTestId("block")).toHaveTextContent("intro:true");
    expect(
      container.querySelector('[data-editor-target="title"]'),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "manual" })).toHaveAttribute(
      "href",
      "/manual.pdf",
    );
    expect(
      screen.getByRole("link", { name: "downloadPhotos" }),
    ).toHaveAttribute("href", "/photos.zip");
    expect(
      screen.getByRole("button", { name: /certificates/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("Certificado — V2")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /downloadApp/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "downloadIos" })).toHaveAttribute(
      "href",
      "https://apps.example/ios",
    );
    expect(
      screen.getByRole("link", { name: "downloadAndroid" }),
    ).toHaveAttribute("href", "https://apps.example/android");
    expect(screen.getByText("Relacionado")).toBeInTheDocument();
    expect(
      container.querySelector('[data-editor-target="specs"]'),
    ).toBeInTheDocument();
  });

  it("keeps gallery swipes, file fallbacks and optional links consistent", () => {
    const data: ProductDetailViewData = {
      ...baseData,
      product: {
        ...baseData.product,
        images: [
          {
            image_id: "first",
            library_id: "first",
            image_url: "/first.webp",
            order: 0,
            is_highlight: false,
            created_at: "",
          },
          {
            image_id: "second",
            library_id: "second",
            image_url: "/second.webp",
            order: 1,
            is_highlight: false,
            created_at: "",
          },
        ],
        files: [
          {
            file_id: "old-manual",
            type: "MANUAL",
            is_active: false,
            file_url: "/manual.pdf",
          } as never,
          {
            file_id: "old-pack",
            type: "IMAGE_PACK",
            is_active: false,
            file_url: "/photos.zip",
          } as never,
          {
            file_id: "hidden-cert",
            type: "CERTIFICATE",
            is_active: false,
            file_url: "/old-cert.pdf",
          } as never,
          {
            file_id: "active-cert",
            type: "CERTIFICATE",
            is_active: true,
            file_url: "/cert.pdf",
            filename: "Certificado",
            version: 1,
          } as never,
          {
            file_id: "invalid-cert",
            type: "CERTIFICATE",
            is_active: true,
            file_url: "",
          } as never,
        ],
        app_store_url: "   ",
        play_store_url: null,
      },
    };
    const { container } = render(
      <ProductDetailView data={data} previewMode editable />,
    );
    const gallery = container.querySelector('[data-editor-target="images"]')!;

    fireEvent.touchStart(gallery, { touches: [{ clientX: 120 }] });
    fireEvent.touchEnd(gallery, { changedTouches: [{ clientX: 60 }] });
    expect(screen.getByRole("img", { name: "Amplificador X" })).toHaveAttribute(
      "src",
      "/second.webp",
    );
    expect(screen.getByRole("link", { name: "manual" })).toHaveAttribute(
      "href",
      "/manual.pdf",
    );
    expect(
      screen.getByRole("link", { name: "downloadPhotos" }),
    ).toHaveAttribute("href", "/photos.zip");
    expect(screen.getByText("Certificado — V1")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /downloadApp/ }),
    ).not.toBeInTheDocument();
  });

  it("shows unique highlighted attributes and all variant names from sorted data", () => {
    const data: ProductDetailViewData = {
      ...baseData,
      product: {
        ...baseData.product,
        variants: [
          {
            variant_id: "later",
            name: "2 Ohms",
            order: 1,
            attributes: [],
          } as never,
          {
            variant_id: "first",
            name: "1 Ohm",
            order: 0,
            attributes: [
              { attribute_id: "power", value: "1200 W", order: 1 },
              { attribute_id: "power", value: "duplicate", order: 2 },
              {
                attribute_id: "channels",
                value: "2",
                order: 0,
                attribute_name: "Canais",
              },
            ],
          } as never,
        ],
        highlight_attributes: ["power", "channels"],
      },
    };

    render(<ProductDetailView data={data} />);

    expect(screen.getByText("2 Ohms")).toBeInTheDocument();
    expect(screen.getByText("1 Ohm")).toBeInTheDocument();
    expect(screen.getByText("1200 W")).toBeInTheDocument();
    expect(screen.queryByText("duplicate")).not.toBeInTheDocument();
    expect(screen.getByText("power")).toBeInTheDocument();
    expect(screen.getByText("Canais")).toBeInTheDocument();
  });
});
