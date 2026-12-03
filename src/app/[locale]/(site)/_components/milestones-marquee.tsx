const MIN_ITEMS_PER_HALF = 12;

interface MilestonesMarqueeProps {
  items: string[];
}

export function MilestonesMarquee({ items }: Readonly<MilestonesMarqueeProps>) {
  if (items.length === 0) return null;

  // Each half of the track must be wider than the viewport, or the end of the
  // list shows up as blank space on wide screens. Repeat the list until a half
  // holds at least MIN_ITEMS_PER_HALF items, and stretch the duration by the
  // same factor so the scroll speed stays the same.
  const copies = Math.max(1, Math.ceil(MIN_ITEMS_PER_HALF / items.length));
  const half = Array.from({ length: copies }, () => items).flat();

  return (
    <section className="overflow-hidden border-y border-white/5 bg-brand-dark py-8">
      {/* Each item carries its own trailing space (pr-16) instead of a flex
          `gap`, so the duplicated list is perfectly periodic and the
          translateX(-50%) loop stays seamless (a flex gap omits the space after
          each copy's last item, causing a half-gap jump every cycle). */}
      <div
        className="marquee-track flex"
        style={{ animationDuration: `${20 * copies}s` }}
      >
        {[...half, ...half].map((text, i) => (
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
