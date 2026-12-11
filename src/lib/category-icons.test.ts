import { describe, expect, it } from "vitest";
import { Cpu, LayoutDashboard, Star, Volume2, Waves } from "lucide-react";
import { getCategoryFallbackIcon } from "./category-icons";

describe("category fallback icons", () => {
  it("uses a specific icon for known categories and a generic icon otherwise", () => {
    expect(getCategoryFallbackIcon("todos")).toBe(Star);
    expect(getCategoryFallbackIcon("amplificadores")).toBe(Volume2);
    expect(getCategoryFallbackIcon("processadores")).toBe(Cpu);
    expect(getCategoryFallbackIcon("crossovers")).toBe(Waves);
    expect(getCategoryFallbackIcon("unknown")).toBe(LayoutDashboard);
  });
});
