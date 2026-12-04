import type { Attribute, AttributeGroup } from "@/api/stetsom/model";
import { describe, expect, it } from "vitest";
import { buildPreviewModel } from "./build-preview-model";
import { initWizardState, newSpec } from "./wizard-store";

describe("buildPreviewModel", () => {
  it("projects the active Portuguese draft into the public product preview", () => {
    const state = initWizardState("create");
    state.category_id = "audio";
    state.name = { pt: "Amplificador" };
    state.description = { pt: "Som automotivo" };
    state.is_discontinued = true;
    state.app_store_url = "https://apps.example/ios";
    const power = newSpec(0, "power");
    power.attribute_id = "wattage";
    power.value = { pt: "100 W", en: "100 watts" };
    power.highlighted = true;
    const spare = newSpec(1);
    state.variations = [
      {
        id: "v1",
        label: "1 Ohm",
        order: 0,
        specs: [power, { ...spare, attribute_id: "", value: { pt: "" } }],
      },
    ];
    state.images = [
      {
        id: "image-1",
        library_id: "asset-1",
        preview_url: "blob:pending-image",
        order: undefined as unknown as number,
        is_highlight: true,
      },
    ];
    state.blocks = [{ id: "block-1", type: "TEXT", data: {}, order: 0 }];
    state.files = [
      {
        id: "file-1",
        library_id: "manual-1",
        file_url: "/manual.pdf",
        type: "MANUAL",
        locale: "pt",
        is_active: true,
      },
    ];

    const preview = buildPreviewModel(
      state,
      [{ id: "audio", name: "Áudio" }],
      [
        {
          id: "wattage",
          name: { pt: "Potência", en: "Power" },
        } as Attribute,
      ],
      [{ id: "power", name: { pt: "Potência" } } as AttributeGroup],
    );

    expect(preview).toMatchObject({
      product: {
        name: "Amplificador",
        description: "Som automotivo",
        is_discontinued: true,
        app_store_url: "https://apps.example/ios",
        play_store_url: null,
        highlight_attributes: ["wattage"],
        variants: [
          {
            attributes: [
              {
                attribute_id: "wattage",
                attribute_name: "Potência",
                group_name: "Potência",
                value: "100 W",
                description: undefined,
                highlighted: true,
              },
            ],
          },
        ],
        images: [{ image_url: "blob:pending-image", order: 0 }],
        page_blocks: [{ block_id: "block-1", type: "TEXT" }],
        files: [{ file_id: "file-1", filename: null }],
      },
      category: { name: "Áudio" },
      relatedProducts: [],
    });
    expect(preview.product.images[0]?.created_at).toEqual(expect.any(String));
  });

  it("uses editor-safe fallbacks when the category or translated names are empty", () => {
    const state = initWizardState("create");
    state.category_id = "missing";
    state.name = { pt: "", en: "Amplifier" };
    state.variations = [
      {
        id: "v1",
        label: "1 Ohm",
        order: 0,
        specs: [
          {
            ...newSpec(0),
            attribute_id: "",
            value: { pt: "Linha livre" },
          },
        ],
      },
    ];

    const preview = buildPreviewModel(state, [], [], []);

    expect(preview.product.name).toBe("Produto sem nome");
    expect(preview.product.description).toBeNull();
    expect(preview.category.name).toBe("");
    expect(preview.product.variants[0]?.attributes[0]).toMatchObject({
      attribute_id: expect.stringMatching(/^spec-/),
      attribute_name: undefined,
      group_id: null,
      group_name: undefined,
      value: "Linha livre",
    });
  });
});
