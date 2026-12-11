import type { GetApiPartnerLocations200Item } from "@/api/stetsom/model";

export function isGpuInitializationError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "GPUInitializationError" ||
      error.constructor.name === "GPUInitializationError")
  );
}

/** Builds popup nodes with textContent so partner data is never parsed as HTML. */
export function buildPopupContent(
  location: GetApiPartnerLocations200Item,
  approximateLabel: string,
): HTMLElement {
  const container = document.createElement("div");
  const name = document.createElement("strong");
  name.className = "text-sm";
  name.textContent = location.name;
  container.appendChild(name);

  const lines = [
    location.address,
    location.city ? `${location.city}, ${location.state}` : undefined,
    location.phone,
  ].filter((line): line is string => Boolean(line));

  for (const line of lines) {
    container.appendChild(document.createElement("br"));
    const span = document.createElement("span");
    span.className = "text-xs";
    span.textContent = line;
    container.appendChild(span);
  }

  if (location.location_precision === "APPROXIMATE") {
    const approximate = document.createElement("div");
    approximate.style.marginTop = "8px";
    approximate.style.color = "#94a3b8";
    approximate.style.fontSize = "11px";
    approximate.style.lineHeight = "1.25";
    approximate.style.textAlign = "right";
    approximate.textContent = approximateLabel;
    container.appendChild(approximate);
  }

  return container;
}
