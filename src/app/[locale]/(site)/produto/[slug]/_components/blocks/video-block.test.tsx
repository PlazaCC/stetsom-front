import { render, screen } from "@testing-library/react";
import type React from "react";
import type { ProductBlock } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";
import { VideoBlock } from "./video-block";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: { productName?: string }) =>
    values?.productName ? `${key}: ${values.productName}` : key,
}));
vi.mock("./block-article", () => ({
  BlockArticle: ({
    children,
    root,
    className,
  }: React.PropsWithChildren<{
    root: { id: string };
    className?: string;
  }>) => (
    <article id={root.id} className={className}>
      {children}
    </article>
  ),
}));
vi.mock("@/components/ui/youtube-embed", () => ({
  YouTubeEmbed: ({ url, title }: { url: string; title: string }) => (
    <output aria-label="YouTube embed">
      {url}:{title}
    </output>
  ),
}));

const block = (data: Record<string, unknown>) =>
  ({ type: "VIDEO", data, block_id: "video-1" }) as ProductBlock;
const rootProps = { id: "video-1", "data-block-scope": "video-1" as const };

describe("VideoBlock", () => {
  it("uses product-aware fallback text and embeds a supported YouTube URL", () => {
    render(
      <VideoBlock
        block={block({ url: "https://www.youtube.com/watch?v=abcdefghijk" })}
        productName="DSP 1200"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
        fullWidth
      />,
    );

    expect(
      screen.getByRole("heading", { name: "blockVideoFeatured: DSP 1200" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("blockVideoDefaultDescription"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "https://www.youtube.com/watch?v=abcdefghijk:blockVideoFeatured: DSP 1200",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("uses explicit copy and the alternate video_url field", () => {
    render(
      <VideoBlock
        block={block({
          title: "Conheça",
          description: "Demonstração",
          video_url: "https://youtu.be/abcdefghijk",
        })}
        productName="DSP 1200"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Conheça" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Demonstração")).toBeInTheDocument();
    expect(
      screen.getByText("https://youtu.be/abcdefghijk:Conheça"),
    ).toBeInTheDocument();
  });

  it("provides a safe external watch link for unsupported URLs and omits media without a URL", () => {
    const { rerender } = render(
      <VideoBlock
        block={block({ url: "https://videos.example.test/clip" })}
        productName="DSP 1200"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );

    expect(
      screen.getByRole("link", { name: "blockVideoWatch" }),
    ).toHaveAttribute("href", "https://videos.example.test/clip");
    expect(screen.getByRole("link")).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("link")).toHaveAttribute("rel", "noreferrer");

    rerender(
      <VideoBlock
        block={block({ title: "", description: "" })}
        productName="DSP 1200"
        fallbackImage="/fallback.webp"
        rootProps={rootProps}
      />,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText(/YouTube embed/)).not.toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
