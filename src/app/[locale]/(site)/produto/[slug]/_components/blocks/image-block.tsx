"use client";

/* eslint-disable @next/next/no-img-element -- CMS blocks can reference dynamic hosts that next/image does not allow. */

import {
  isExternalLink,
  toBlockHeading,
  toImageBlockData,
} from "@/lib/utils/product";
import { useTranslations } from "next-intl";

import { BlockArticle } from "./block-article";
import { BlockHeader } from "./block-header";
import type { BlockComponentProps } from "./types";

interface ImageItemProps {
  src: string;
  alt: string;
  /** Validated link target. When present the image becomes a link. */
  href?: string;
  newTabLabel: string;
}

/**
 * A single block image. Keeps the intrinsic aspect ratio (`h-auto w-full`) so
 * it scales on every viewport, and — when the author set a URL — wraps it in an
 * anchor. External links open in a new tab with `rel="noopener noreferrer"`;
 * the alt text doubles as the link's accessible name.
 */
function ImageItem({ src, alt, href, newTabLabel }: ImageItemProps) {
  const image = (
    <img src={src} alt={alt} className="blockImage__image h-auto w-full" />
  );

  if (!href) return image;

  const external = isExternalLink(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="blockImage__link block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {image}
      {external && <span className="sr-only"> {newTabLabel}</span>}
    </a>
  );
}

export function ImageBlock({
  block,
  productName,
  fallbackImage,
  rootProps,
}: BlockComponentProps) {
  const t = useTranslations("ProductDetail");
  const data = toImageBlockData(block.data);
  const { title, description } = toBlockHeading(block.data);
  const image = data.file_url || fallbackImage;
  const hasHeading = Boolean(title || description);
  const newTabLabel = t("blockImageNewTab");

  const imageItem = (
    <div className="blockImage__item relative w-full">
      <ImageItem
        src={image}
        alt={data.alt ?? `${productName} visual`}
        href={data.url}
        newTabLabel={newTabLabel}
      />
    </div>
  );

  if (data.layout === "side") {
    return (
      <BlockArticle root={rootProps} baseClass="blockImage">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
          {/* Imagem: 50% no desktop */}
          <div className="flex w-full flex-col gap-3 lg:w-1/2">
            {imageItem}
          </div>
          {/* Conteúdo ao lado — só renderiza (e só ganha padding) com conteúdo */}
          {hasHeading && (
            <div className="blockImage__content w-full px-4 lg:w-1/2 lg:px-10">
              <BlockHeader
                title={title}
                description={description}
                classPrefix="blockImage"
              />
            </div>
          )}
        </div>
        {data.caption && (
          <p className="blockImage__caption mt-3 text-sm text-text-subtle">
            {data.caption}
          </p>
        )}
      </BlockArticle>
    );
  }

  return (
    <BlockArticle root={rootProps} baseClass="blockImage" className="space-y-3">
      <BlockHeader
        title={title}
        description={description}
        classPrefix="blockImage"
        className="mb-1"
      />
      {imageItem}
      {data.caption && (
        <p className="blockImage__caption text-sm text-text-subtle">
          {data.caption}
        </p>
      )}
    </BlockArticle>
  );
}
