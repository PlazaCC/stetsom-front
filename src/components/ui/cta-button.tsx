import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";

interface CTAButtonProps {
  href: string;
  label: string;
  variant?: "brand" | "brand-dark";
  size?: "sm" | "md";
  external?: boolean;
  className?: string;
  analyticsId?: string;
  analyticsSection?: string;
}

export function CTAButton({
  href,
  label,
  variant = "brand",
  size = "md",
  external = false,
  className,
  analyticsId,
  analyticsSection,
}: Readonly<CTAButtonProps>) {
  const classes = cn(
    buttonVariants({ variant, size }),
    "inline-flex items-center gap-2",
    className,
  );
  const analyticsProps =
    analyticsId && analyticsSection
      ? {
          "data-analytics-id": analyticsId,
          "data-analytics-section": analyticsSection,
        }
      : {};

  if (external) {
    return (
      <a
        href={href}
        {...analyticsProps}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {label}
        <ExternalLink size={18} />
      </a>
    );
  }

  return (
    <Link
      href={href as Parameters<typeof Link>[0]["href"]}
      {...analyticsProps}
      className={classes}
    >
      {label}
      <ArrowRight className="size-4" strokeWidth={2.5} />
    </Link>
  );
}
