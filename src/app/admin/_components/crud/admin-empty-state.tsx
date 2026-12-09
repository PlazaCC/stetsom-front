import { cn } from "@/lib/utils";
import { Inbox, type LucideIcon } from "lucide-react";

interface AdminEmptyStateProps {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}

export function AdminEmptyState({
  title = "Nenhum item encontrado",
  description,
  icon: Icon = Inbox,
  action,
  className,
}: AdminEmptyStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-4 py-12 text-center sm:py-16",
        className,
      )}
    >
      <Icon className="size-10 text-muted-foreground/40" aria-hidden="true" />
      <div className="max-w-lg space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
