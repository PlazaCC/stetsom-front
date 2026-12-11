import { describe, expect, it } from "vitest";
import { resolveWarrantyFloatRoute } from "./warranty-float";

describe("warranty float route resolution", () => {
  it("maps canonical, dynamic and trailing-slash routes to CMS settings", () => {
    expect(resolveWarrantyFloatRoute("/")).toBe("home");
    expect(resolveWarrantyFloatRoute("/produtos/")).toBe("catalog");
    expect(resolveWarrantyFloatRoute("/produtos/amplificadores/linha-a")).toBe(
      "category",
    );
    expect(resolveWarrantyFloatRoute("/produto/amplificador")).toBe("product");
    expect(resolveWarrantyFloatRoute("/sobre/")).toBe("about");
    expect(resolveWarrantyFloatRoute("/suporte")).toBe("support");
    expect(resolveWarrantyFloatRoute("/institucional")).toBeNull();
  });
});
