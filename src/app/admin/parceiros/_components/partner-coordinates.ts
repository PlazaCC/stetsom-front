const COORDINATE_PATTERN = /[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)/g;

export function formatCoordinate(value: number): string {
  let formatted = value.toFixed(8);
  while (formatted.endsWith("0")) formatted = formatted.slice(0, -1);
  if (formatted.endsWith(".")) formatted = formatted.slice(0, -1);
  return formatted;
}

/** Parses pasted coordinates in decimal point or comma notation. */
export function parseCoordinates(value: string): number[] {
  return (value.match(COORDINATE_PATTERN) ?? [])
    .map((coordinate) => Number(coordinate.replace(",", ".")))
    .filter(Number.isFinite);
}
