import { RichText } from "@/components/editor/block-text/rich-text";
import { Container } from "@/components/ui/container";
import { SectionLabel } from "@/components/ui/section-label";
import Image from "next/image";
import { EditableSection } from "../../_components/editable-section";

const INLINE_TAGS = new Set(["span", "strong", "b", "em", "i", "u", "s"]);

function isWordCharacter(value: string | undefined) {
  if (!value) return false;
  const code = value.toLowerCase().charCodeAt(0);
  return (
    (code >= 48 && code <= 57) ||
    (code >= 97 && code <= 122) ||
    value === "_" ||
    value === "ç" ||
    "áàâãéêíóôõúü".includes(value.toLowerCase())
  );
}

function inlineTagEnd(html: string, start: number, closing: boolean) {
  const prefix = closing ? "</" : "<";
  if (!html.startsWith(prefix, start)) return null;
  let index = start + prefix.length;
  const nameStart = index;
  while (index < html.length && /[a-z]/i.test(html[index])) index += 1;
  const name = html.slice(nameStart, index).toLowerCase();
  if (!INLINE_TAGS.has(name)) return null;
  if (closing && html[index] !== ">") return null;
  const end = html.indexOf(">", index);
  return end < 0 ? null : { name, end: end + 1 };
}

function keepPowerPhraseTogether(title?: string) {
  if (!title) return title;
  const lower = title.toLowerCase();
  let search = 0;
  while (search < title.length) {
    const start = lower.indexOf("na", search);
    if (start < 0) return title;
    const afterNa = start + 2;
    if (isWordCharacter(title[start - 1]) || isWordCharacter(title[afterNa])) {
      search = afterNa;
      continue;
    }

    let cursor = afterNa;
    let closingTags = "";
    while (true) {
      const tag = inlineTagEnd(title, cursor, true);
      if (!tag) break;
      closingTags += title.slice(cursor, tag.end);
      cursor = tag.end;
    }

    const gapStart = cursor;
    let separated = false;
    while (cursor < title.length && title[cursor].trim() === "") {
      separated = true;
      cursor += 1;
    }
    if (lower.startsWith("&nbsp;", cursor)) {
      separated = true;
      cursor += 6;
    }
    if (lower.startsWith("<br", cursor)) {
      const end = title.indexOf(">", cursor + 3);
      if (end >= 0) {
        separated = true;
        cursor = end + 1;
      }
    }
    if (!separated || cursor === gapStart) {
      search = afterNa;
      continue;
    }

    let openingTags = "";
    while (true) {
      const tag = inlineTagEnd(title, cursor, false);
      if (!tag) break;
      openingTags += title.slice(cursor, tag.end);
      cursor = tag.end;
      while (cursor < title.length && title[cursor].trim() === "") cursor += 1;
    }

    const word = "potência";
    const wordEnd = cursor + word.length;
    if (lower.startsWith(word, cursor) && !isWordCharacter(title[wordEnd])) {
      return `${title.slice(0, afterNa)}${closingTags}\u00a0${openingTags}${title.slice(cursor)}`;
    }
    search = afterNa;
  }
  return title;
}

interface AboutHeroSectionProps {
  locale: string;
  editable?: boolean;
  section: {
    url?: string;
    imageAlt?: string;
    label?: string;
    title?: string;
    description?: string;
    foundedYear?: string;
    stats?: Array<{
      value: string;
      label: string;
    }>;
  };
}

export function AboutHeroSection({
  section,
  locale,
  editable = false,
}: Readonly<AboutHeroSectionProps>) {
  return (
    <EditableSection target="section:hero" editable={editable}>
      <section className="relative hero-offset flex min-h-109.75 items-center overflow-hidden bg-brand-dark">
        {section.url && (
          <Image
            src={section.url}
            alt={section.imageAlt ?? "Stetsom"}
            fill
            className="object-cover opacity-35"
            sizes="100vw"
            priority
          />
        )}
        <div className="bg-gradient-dark-overlay absolute inset-0" />

        <Container className="relative z-10 flex min-h-109.75 flex-col justify-start md:flex-row md:items-end md:justify-between md:pb-6">
          <div className="grid lg:grid-cols-[1fr_428px] lg:items-end lg:gap-10">
            <div>
              <SectionLabel label={section.label ?? ""} />
              <RichText
                headingLevel={1}
                content={
                  locale === "pt-BR"
                    ? keepPowerPhraseTogether(section.title)
                    : section.title
                }
                className="mt-1 font-sans-condensed text-[clamp(2rem,12vw,3rem)] font-black text-white uppercase md:leading-18.5 lg:text-display-2xl"
              />
              <RichText
                className="mt-4 max-w-125 text-base text-text-subtle-dark"
                content={section.description}
              />
            </div>

            {section.stats?.length ? (
              <div className="relative pt-5">
                <span className="pointer-events-none absolute -right-8 -bottom-20 font-sans-condensed text-[130px] leading-none font-black text-white/10 lg:-top-24 lg:right-0 lg:bottom-0">
                  {section.foundedYear ?? "1989"}
                </span>
                <div className="grid grid-cols-2">
                  {section.stats.map((stat) => (
                    <div key={stat.label} className="px-4 py-4">
                      <p className="font-sans-condensed text-display-sm font-black text-white">
                        {stat.value.replace("+", "")}
                        <span className="text-brand">+</span>
                      </p>
                      <p className="mt-1 font-sans text-sm font-medium text-text-subtle-dark uppercase">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </Container>
      </section>
    </EditableSection>
  );
}
