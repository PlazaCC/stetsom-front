import { describe, expect, it } from "vitest";
import {
  isAppLocale,
  toApiLocale,
  toAppLocale,
  toDisplayLocale,
} from "./locale";

describe("locale boundaries", () => {
  it("recognizes supported app locales and normalizes regional API locale values", () => {
    expect(isAppLocale("pt-BR")).toBe(true);
    expect(isAppLocale("pt")).toBe(false);
    expect(toApiLocale("en-US")).toBe("en");
    expect(toApiLocale("es-MX")).toBe("es");
    expect(toApiLocale("pt-BR")).toBe("pt");
  });

  it("uses the correct display locale for API locale codes", () => {
    expect(toAppLocale("pt")).toBe("pt-BR");
    expect(toAppLocale("en")).toBe("en");
    expect(toDisplayLocale("es-ES")).toBe("es");
  });
});
