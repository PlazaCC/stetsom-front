"use client";
import { adminHref } from "@/lib/admin-url";

import { useGetApiBannersActive } from "@/api/stetsom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminEmptyState } from "@/app/admin/_components/crud/admin-empty-state";
import { AdminPrimaryActionLink } from "@/app/admin/_components/crud/admin-primary-action-link";
import {
  AdminLabel,
  AdminSelect,
} from "@/app/admin/_components/crud/admin-input";
import { ChevronLeft, ChevronRight, ImageIcon, Languages } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const LOCALES = [
  { value: "pt", label: "Português" },
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
] as const;

export function AdminHomeBanners() {
  const [locale, setLocale] = useState<(typeof LOCALES)[number]["value"]>("pt");
  const [activeIndex, setActiveIndex] = useState(0);
  const banners = useGetApiBannersActive({ locale });
  const slides = banners.data?.items ?? [];
  const isEmpty = !banners.isPending && !banners.isError && slides.length === 0;

  useEffect(() => {
    if (slides.length < 2) return;
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [slides.length]);

  const showSlide = (index: number) => {
    setActiveIndex((index + slides.length) % slides.length);
  };
  const adjacentSlide = (offset: number) =>
    slides[(activeIndex + offset + slides.length) % slides.length];

  return (
    <section
      aria-labelledby="admin-home-banners-heading"
      className="rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-home-banners-heading" className="text-lg font-semibold">
            Banners rotativos
          </h2>
        </div>
        <AdminLabel variant="control" className="cursor-pointer">
          <Languages
            aria-hidden="true"
            className="size-4 text-muted-foreground"
          />
          <span className="sr-only">Idioma dos banners</span>
          <AdminSelect
            aria-label="Idioma dos banners"
            value={locale}
            onChange={(event) => {
              setLocale(
                event.target.value as (typeof LOCALES)[number]["value"],
              );
              setActiveIndex(0);
            }}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            {LOCALES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </AdminSelect>
        </AdminLabel>
      </div>

      <div
        className="relative overflow-hidden rounded-lg bg-muted/70"
        aria-live="polite"
      >
        {banners.isPending ? (
          <div role="status" aria-label="Carregando banners">
            <span className="sr-only">Carregando banners…</span>
            <Skeleton aria-hidden="true" className="h-28 w-full rounded-lg" />
          </div>
        ) : banners.isError ? (
          <div className="flex h-[112px] items-center justify-center px-4 text-center text-sm text-muted-foreground">
            Não foi possível carregar os banners ativos.
          </div>
        ) : slides.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-background/60">
            <AdminEmptyState
              title="Nenhum banner ativo neste idioma"
              description="Ative um banner para exibi-lo nesta área do painel."
              icon={ImageIcon}
              action={
                <AdminPrimaryActionLink href={adminHref("/admin/banners")}>
                  Gerenciar banners
                </AdminPrimaryActionLink>
              }
              className="py-4 [&_svg]:size-7"
            />
          </div>
        ) : (
          <>
            <div className="relative h-[112px] w-full">
              {slides.length > 1 && adjacentSlide(-1) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={adjacentSlide(-1)?.desktop_image_url}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="absolute top-1/2 left-[8%] aspect-[12/5] w-[25%] -translate-y-1/2 rounded-lg object-cover opacity-80 shadow-md"
                />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slides[activeIndex]?.desktop_image_url}
                alt={slides[activeIndex]?.title || "Banner ativo no site"}
                draggable={false}
                className={`absolute top-1/2 left-1/2 z-10 aspect-[12/5] -translate-x-1/2 -translate-y-1/2 rounded-lg object-cover shadow-lg ${slides.length > 1 ? "w-[32%]" : "w-[42%]"}`}
              />
              {slides.length > 1 && adjacentSlide(1) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={adjacentSlide(1)?.desktop_image_url}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="absolute top-1/2 right-[8%] aspect-[12/5] w-[25%] -translate-y-1/2 rounded-lg object-cover opacity-80 shadow-md"
                />
              )}
            </div>
            {slides.length > 1 && (
              <>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  aria-label="Banner anterior"
                  onClick={() => showSlide(activeIndex - 1)}
                  className="absolute top-1/2 left-2 z-20 size-8 -translate-y-1/2 rounded-full shadow"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  aria-label="Próximo banner"
                  onClick={() => showSlide(activeIndex + 1)}
                  className="absolute top-1/2 right-2 z-20 size-8 -translate-y-1/2 rounded-full shadow"
                >
                  <ChevronRight className="size-4" />
                </Button>
                <div className="absolute inset-x-0 bottom-[18px] z-20 flex justify-center gap-1.5">
                  {slides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      aria-label={`Mostrar banner ${index + 1} de ${slides.length}`}
                      aria-current={activeIndex === index ? "true" : undefined}
                      onClick={() => showSlide(index)}
                      className={`size-2 rounded-full border border-white shadow ${activeIndex === index ? "bg-white" : "bg-black/40"}`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {slides.length > 0
            ? `${activeIndex + 1} de ${slides.length} banners ativos`
            : ""}
        </p>
        {!isEmpty && (
          <Link
            href={adminHref("/admin/banners")}
            className="inline-flex items-center gap-1 text-sm font-medium text-cms-primary hover:underline"
          >
            Ver todos os banners <ChevronRight className="size-4" />
          </Link>
        )}
      </div>
    </section>
  );
}
