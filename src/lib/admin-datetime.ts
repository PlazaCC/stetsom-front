import { useGetApiAuthMe } from "@/api/stetsom";

export const DEFAULT_ADMIN_TIME_ZONE = "America/Sao_Paulo";

const DEFAULT_ADMIN_DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  dateStyle: "short",
  timeStyle: "short",
};

export function resolveAdminTimeZone(timeZone?: string | null): string {
  if (!timeZone) return DEFAULT_ADMIN_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone }).format(0);
    return timeZone;
  } catch {
    return DEFAULT_ADMIN_TIME_ZONE;
  }
}

export function useAdminTimeZone(): string {
  const profile = useGetApiAuthMe();
  return resolveAdminTimeZone(profile.data?.time_zone);
}

export function formatAdminInstant(
  value: string | Date | null | undefined,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = DEFAULT_ADMIN_DATE_FORMAT_OPTIONS,
): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      ...options,
      timeZone: resolveAdminTimeZone(timeZone),
    }).format(date);
  } catch {
    return "—";
  }
}
