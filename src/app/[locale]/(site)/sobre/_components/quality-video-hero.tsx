"use client";

import { RichText } from "@/components/editor/block-text/rich-text";

import { Play, X } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { resolveVideoSource, type VideoSource } from "@/lib/video-embed";
import { stripHtmlTags } from "@/lib/utils/plain-text";

interface QualityVideoHeroProps {
  label?: string;
  title: string;
  /** Muted loop played behind the title. */
  backgroundVideoUrl?: string;
  /**
   * Video opened by the Play button — an uploaded file or a YouTube/Vimeo
   * link; falls back to the background loop.
   */
  fullVideoUrl?: string;
  /** Poster for the loop and fallback when there is no video. */
  posterUrl?: string;
  posterAlt?: string;
  playLabel?: string;
}

export function QualityVideoHero({
  title,
  backgroundVideoUrl,
  fullVideoUrl,
  posterUrl,
  posterAlt = "",
  playLabel,
}: Readonly<QualityVideoHeroProps>) {
  const t = useTranslations("About");
  const backgroundRef = useRef<HTMLVideoElement>(null);
  const [playerOpen, setPlayerOpen] = useState(false);

  const playerSource = resolveVideoSource(
    fullVideoUrl || backgroundVideoUrl || "",
  );

  // Respect reduced-motion: keep the poster frame instead of looping.
  useEffect(() => {
    const video = backgroundRef.current;
    if (!video) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (query.matches) video.pause();
      else void video.play().catch(() => {});
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [backgroundVideoUrl]);

  // Pause the loop while the full video is playing.
  useEffect(() => {
    const video = backgroundRef.current;
    if (!video) return;
    if (playerOpen) video.pause();
    else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void video.play().catch(() => {});
    }
  }, [playerOpen]);

  const closePlayer = useCallback(() => setPlayerOpen(false), []);

  let backgroundVisual: ReactNode = null;
  if (backgroundVideoUrl) {
    backgroundVisual = (
      <video
        ref={backgroundRef}
        src={backgroundVideoUrl}
        poster={posterUrl}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  } else if (posterUrl) {
    backgroundVisual = (
      <Image
        src={posterUrl}
        alt={posterAlt}
        fill
        sizes="100vw"
        className="object-cover"
      />
    );
  }

  return (
    <section className="relative flex h-120 items-center justify-center overflow-hidden bg-brand-dark lg:h-[80vh]">
      {backgroundVisual}
      <div className="absolute inset-0 bg-black/60" />

      <div className="relative z-10 flex w-full flex-col items-center px-4 text-center">
        <RichText
          headingLevel={2}
          className="mt-3 font-sans-condensed text-5xl leading-none font-black text-balance text-white uppercase lg:text-display-2xl"
          content={title}
        />

        {playerSource && (
          <button
            type="button"
            onClick={() => setPlayerOpen(true)}
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand px-8 py-3 font-sans-condensed text-base font-bold text-white uppercase transition-colors hover:bg-white hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            {playLabel || t("playVideo")}
          </button>
        )}
      </div>

      {playerOpen && playerSource && (
        <VideoModal
          source={playerSource}
          title={stripHtmlTags(title).split("\n").join(" ")}
          closeLabel={t("closeVideo")}
          onClose={closePlayer}
        />
      )}
    </section>
  );
}

interface VideoModalProps {
  source: VideoSource;
  title: string;
  closeLabel: string;
  onClose: () => void;
}

function VideoModal({
  source,
  title,
  closeLabel,
  onClose,
}: Readonly<VideoModalProps>) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm sm:p-8">
      <button
        type="button"
        aria-label={closeLabel}
        className="absolute inset-0"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-5xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute -top-12 right-0 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-brand focus-visible:outline-2 focus-visible:outline-white"
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        <div className="aspect-video w-full overflow-hidden rounded-md bg-black shadow-2xl">
          {source.kind === "embed" ? (
            <iframe
              src={source.src}
              title={title}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <video
              src={source.src}
              controls
              autoPlay
              playsInline
              className="h-full w-full object-contain"
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
