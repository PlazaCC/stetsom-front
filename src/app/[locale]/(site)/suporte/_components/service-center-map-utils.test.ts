import { describe, expect, it } from "vitest";
import type { GetApiPartnerLocations200Item } from "@/api/stetsom/model";
import {
  buildPopupContent,
  isGpuInitializationError,
} from "./service-center-map-utils";

const location = (overrides: Record<string, unknown> = {}) =>
  ({
    id: "center-1",
    name: "<img src=x onerror=alert(1)>",
    type: "SERVICE_CENTER",
    address: "Rua A",
    city: "Recife",
    state: "PE",
    phone: "(81) 1234-5678",
    location_precision: "APPROXIMATE",
    ...overrides,
  }) as GetApiPartnerLocations200Item;

describe("service center map utilities", () => {
  it("creates a safe, readable popup and marks approximate coordinates", () => {
    const popup = buildPopupContent(location(), "Localização aproximada");

    expect(popup.querySelector("img")).toBeNull();
    expect(popup.querySelector("strong")?.textContent).toBe(
      "<img src=x onerror=alert(1)>",
    );
    expect(popup.textContent).toContain("Rua A");
    expect(popup.textContent).toContain("Recife, PE");
    expect(popup.textContent).toContain("Localização aproximada");
  });

  it("omits absent details and approximate notices for confirmed coordinates", () => {
    const popup = buildPopupContent(
      location({
        address: null,
        city: "",
        phone: null,
        location_precision: "CONFIRMED",
      }),
      "Approximate",
    );

    expect(popup.querySelectorAll("span")).toHaveLength(0);
    expect(popup.textContent).not.toContain("Approximate");
  });

  it("recognizes only GPU initialization errors", () => {
    const gpuError = new Error("GPU unavailable");
    gpuError.name = "GPUInitializationError";
    expect(isGpuInitializationError(gpuError)).toBe(true);
    expect(isGpuInitializationError(new Error("Network failure"))).toBe(false);
    expect(isGpuInitializationError("GPUInitializationError")).toBe(false);
  });
});
