import { CTAButton } from "@/components/ui/cta-button";
import { SectionLabel } from "@/components/ui/section-label";
import Image from "next/image";

type HistorySection = {
  image: string;
  imageAlt: string;
  label: string;
  title: string;
  subtitle?: string;
  ctaHref: string;
  ctaLabel: string;
};

interface OurHistoryProps {
  section: HistorySection;
}

export function OurHistory({ section }: Readonly<OurHistoryProps>) {
  return (
    <section className="bg-brand-dark">
      {/* Mobile: image on top, content below */}
      <div className="lg:hidden">
        <div className="relative aspect-16/11 w-full overflow-hidden">
          <Image
            src={section.image}
            alt={section.imageAlt}
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 0px, 100vw"
          />
        </div>
        <div className="px-5 py-10 sm:px-8 sm:py-12">
          <SectionLabel
            rich
            label={section.label}
            title={section.title}
            subtitle={section.subtitle}
            dark
          />
          <CTAButton
            href={section.ctaHref}
            label={section.ctaLabel}
            analyticsId="history-cta"
            analyticsSection="history"
            variant="brand"
            size="sm"
            className="mt-4"
          />
        </div>
      </div>

      {/* Desktop: image flush-left (no left padding), content padded right */}
      <div className="hidden lg:flex lg:min-h-132">
        <div className="mx-auto flex w-full max-w-360">
          <div className="relative w-182.75 min-w-0 self-stretch overflow-hidden">
            <Image
              src={section.image}
              alt={section.imageAlt}
              fill
              className="object-cover"
              sizes="(max-width: 1023px) 0px, 731px"
            />
          </div>
          <div className="flex flex-1 items-center py-16 pr-42.5 pl-22.75">
            <div className="w-full max-w-122">
              <SectionLabel
                rich
                label={section.label}
                title={section.title}
                subtitle={section.subtitle}
                dark
              />
              <CTAButton
                href={section.ctaHref}
                label={section.ctaLabel}
                analyticsId="history-cta"
                analyticsSection="history"
                variant="brand"
                size="sm"
                className="mt-5"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
