import { beforeEach, describe, expect, it, vi } from "vitest";

const { orvalClient } = vi.hoisted(() => ({ orvalClient: vi.fn() }));
vi.mock("@/api/stetsom/orval-client", () => ({ orvalClient }));

import {
  downloadProductSpecSheet,
  downloadTemplateSpecSheet,
  specSheetFilename,
} from "./download-spec-sheet";

describe("spec sheet downloads", () => {
  beforeEach(() => {
    orvalClient.mockReset().mockResolvedValue(new Blob(["workbook"]));
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: vi.fn(() => "blob:workbook"),
      revokeObjectURL: vi.fn(),
    });
  });

  it("downloads the product sheet with trimmed variant names", async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    await downloadProductSpecSheet("p/1", {
      variantNames: [" 2 Ohm ", "", " 4 Ohm"],
      filename: "product.xlsx",
    });
    expect(orvalClient).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/api/spec-sheets/products/p/1",
        params: { variants: "2 Ohm,4 Ohm" },
        responseType: "blob",
      }),
    );
    expect(click).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:workbook");
    click.mockRestore();
  });

  it("omits empty variant filters and creates a template download", async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    await downloadTemplateSpecSheet("t1", {
      variantNames: [" ", ""],
      filename: "template.xlsx",
    });
    expect(orvalClient).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/api/spec-sheets/templates/t1",
        params: undefined,
      }),
    );
    expect(click).toHaveBeenCalledOnce();
    click.mockRestore();
  });

  it("normalizes a localized name into a safe workbook filename", () => {
    expect(specSheetFilename("Amplificador Áudio 2.0")).toBe(
      "especificacoes-amplificador-audio-2-0.xlsx",
    );
    expect(specSheetFilename(" !!! ")).toBe("especificacoes-produto.xlsx");
  });
});
