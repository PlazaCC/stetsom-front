import { cn } from "@/lib/utils";

interface ProductEditorLayoutProps {
  preview: React.ReactNode;
  panel: React.ReactNode;
  device?: "mobile" | "desktop";
  className?: string;
}

export function ProductEditorLayout({
  preview,
  panel,
  device = "desktop",
  className,
}: ProductEditorLayoutProps) {
  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-1 flex-col overflow-hidden lg:flex-row",
        className,
      )}
    >
      <aside
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden border-border bg-card transition-[width] duration-200 lg:border-l",
          device === "mobile"
            ? "min-w-0 flex-1"
            : "lg:w-120 lg:min-w-80 lg:flex-none",
        )}
      >
        {panel}
      </aside>
      <div
        className={cn(
          "min-h-0 overflow-hidden max-lg:h-[38%] max-lg:shrink-0",
          device === "mobile"
            ? "lg:w-[411px] lg:max-w-[55%] lg:shrink-0"
            : "min-w-0 flex-1",
        )}
      >
        {preview}
      </div>
    </div>
  );
}
