interface MilestonesMarqueeProps {
  items: string[];
}

export function MilestonesMarquee({ items }: Readonly<MilestonesMarqueeProps>) {
  if (items.length === 0) return null;

  return (
    <section className="overflow-hidden border-y border-white/5 bg-brand-dark py-8">
      {/* Each item carries its own trailing space (pr-16) instead of a flex
          `gap`, so the duplicated list is perfectly periodic and the
          translateX(-50%) loop stays seamless (a flex gap omits the space after
          each copy's last item, causing a half-gap jump every cycle). */}
      <div className="marquee-track flex">
        {[...items, ...items].map((text, i) => (
          <span
            key={`${text}-${i}`}
            className="shrink-0 pr-16 font-sans-condensed text-2xl font-black tracking-widest text-white/20 uppercase"
          >
            {text}
          </span>
        ))}
      </div>
    </section>
  );
}
