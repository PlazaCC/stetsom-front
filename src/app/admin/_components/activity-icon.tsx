import {
  Activity,
  Download,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  Upload,
  type LucideIcon,
} from "lucide-react";

const ACTIVITY_STYLE: Record<string, { icon: LucideIcon; className: string }> =
  {
    CREATE: {
      icon: Plus,
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    UPDATE: {
      icon: Pencil,
      className:
        "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    },
    DELETE: {
      icon: Trash2,
      className:
        "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
    },
    PUBLISH: {
      icon: Upload,
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    },
    LOGIN: {
      icon: LogIn,
      className:
        "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
    },
    LOGOUT: { icon: LogOut, className: "bg-muted text-muted-foreground" },
    DOWNLOAD: {
      icon: Download,
      className:
        "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    },
    EXPORT: {
      icon: Download,
      className:
        "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
    },
  };

export function ActivityIcon({
  action,
  className = "size-9",
}: {
  action: string;
  className?: string;
}) {
  const visual = ACTIVITY_STYLE[action] ?? {
    icon: Activity,
    className: "bg-muted text-muted-foreground",
  };
  const Icon = visual.icon;
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${className} ${visual.className}`}
    >
      <Icon aria-hidden="true" className="size-4" />
    </span>
  );
}
