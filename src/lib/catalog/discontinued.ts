export function shouldIncludeDiscontinued(
  query: string | undefined,
  preference: string | null | undefined,
): boolean {
  return preference === "1" || (Boolean(query?.trim()) && preference !== "0");
}
