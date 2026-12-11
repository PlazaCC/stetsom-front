import Link from "next/link";
import { ArrowRight } from "lucide-react";

type Stat = { label: string; value: string | number };

interface AdminHomeStatCardProps {
  title: string;
  href: string;
  actionLabel: string;
  stats: Stat[];
}

export function AdminHomeStatCard({
  title,
  href,
  actionLabel,
  stats,
}: AdminHomeStatCardProps) {
  return (
    <section className="flex min-h-[132px] flex-col rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link
          href={href}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-medium text-cms-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {actionLabel} <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>

      <div className="mt-2 flex flex-1 flex-col justify-center divide-y divide-border">
        {stats.map((stat) => (
          <div key={stat.label} className="py-1.5 first:pt-0 last:pb-0">
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className="mt-0.5 text-3xl leading-none font-bold tabular-nums sm:text-4xl">
              {stat.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
