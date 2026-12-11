import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) =>
    key === "playVideo" ? "Assistir vídeo" : "Fechar vídeo",
}));
vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content: string }) => <h2>{content}</h2>,
}));
vi.mock("next/image", () => ({
  default: ({
    fill,
    sizes,
    src,
    alt,
  }: React.ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    sizes?: string;
  }) => {
    void fill;
    void sizes;
    return (
      <span role="img" aria-label={alt} data-testid="poster" data-src={src} />
    );
  },
}));

import { QualityVideoHero } from "./quality-video-hero";

describe("QualityVideoHero", () => {
  let media: MediaQueryList;
  beforeEach(() => {
    motion.reduced = false;
    media = {
      matches: false,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    };
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ ...media, matches: motion.reduced })),
    );
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(
      () => undefined,
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.style.overflow = "";
  });

  it("shows the poster fallback and hides playback controls when no video is available", () => {
    render(
      <QualityVideoHero
        title="Nossa qualidade"
        posterUrl="/poster.webp"
        posterAlt="Fábrica"
      />,
    );
    expect(screen.getByRole("img", { name: "Fábrica" })).toHaveAttribute(
      "data-src",
      "/poster.webp",
    );
    expect(
      screen.queryByRole("button", { name: "Assistir vídeo" }),
    ).not.toBeInTheDocument();
  });

  it("opens an accessible embedded video, pauses the background and restores state on Escape", async () => {
    const { container } = render(
      <QualityVideoHero
        title={"<b>Controle</b>\nde qualidade"}
        backgroundVideoUrl="/loop.mp4"
        fullVideoUrl="https://youtu.be/abc123XYZ89"
        playLabel="Reproduzir filme"
      />,
    );
    const background = container.querySelector("video") as HTMLVideoElement;
    expect(background).toHaveAttribute("src", "/loop.mp4");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir filme" }));
    const dialog = screen.getByRole("dialog", {
      name: "Controle de qualidade",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.querySelector("iframe")).toHaveAttribute(
      "src",
      expect.stringContaining("youtube-nocookie.com/embed/abc123XYZ89"),
    );
    expect(document.body.style.overflow).toBe("hidden");
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(document.body.style.overflow).toBe("");
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(3);
  });

  it("honors reduced motion, uses a hosted full video and closes from the backdrop", async () => {
    motion.reduced = true;
    render(
      <QualityVideoHero
        title="Qualidade"
        backgroundVideoUrl="/loop.mp4"
        fullVideoUrl="https://cdn.test/full.webm"
        posterUrl="/poster.webp"
      />,
    );
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Assistir vídeo" }));
    expect(screen.getByRole("dialog").querySelector("video")).toHaveAttribute(
      "src",
      "https://cdn.test/full.webm",
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Fechar vídeo" })[0]!,
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });
});
