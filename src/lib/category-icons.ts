import {
  Cpu,
  LayoutDashboard,
  Star,
  Volume2,
  Waves,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  todos: Star,
  amplificadores: Volume2,
  processadores: Cpu,
  crossovers: Waves,
};

export function getCategoryFallbackIcon(slug: string): LucideIcon {
  return CATEGORY_ICONS[slug] ?? LayoutDashboard;
}
