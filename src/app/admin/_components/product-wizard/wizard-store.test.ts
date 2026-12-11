import { describe, expect, it } from "vitest";
import type { CmsProductDetailPayload } from "@/api/stetsom/model";
import {
  buildPayload,
  combineLaunchDate,
  deriveStatus,
  draftOf,
  findSpecIssues,
  initWizardState,
  newSpec,
  newVariation,
  publishedLocales,
  selectProductSlug,
  templateLayoutOf,
  wizardReducer,
} from "./wizard-store";

describe("product wizard state", () => {
  it("hydrates localized product details into ordered editable CMS state", () => {
    const detail = {
      product: {
        id: "product-1",
        name: { pt: "Amplificador &amp; Som", en: "Amplifier" },
        description: { pt: "Potência &amp; áudio" },
        variants: [
          {
            variant_id: "variant-2",
            name: "2 Ohm",
            order: 1,
            attributes: [
              {
                attribute_id: "power",
                attribute_name: { pt: "Potência" },
                value: null,
                description: null,
                group_id: null,
                order: 2,
                highlighted: true,
              },
            ],
          },
          {
            variant_id: "variant-1",
            name: "1 Ohm",
            order: 0,
            attributes: [
              {
                attribute_id: "impedance",
                value: { pt: "1 Ohm" },
                description: { en: "At 1 ohm" },
                group_id: "audio",
                order: 1,
                highlighted: false,
              },
            ],
          },
        ],
        images: [
          {
            image_id: "image-2",
            library_id: "asset-2",
            image_url: null,
            order: 1,
            is_highlight: false,
          },
          {
            image_id: "image-1",
            library_id: "asset-1",
            image_url: "/hero.webp",
            order: 0,
            is_highlight: true,
          },
        ],
        page_blocks: [
          { block_id: "block-2", type: "TEXT", data: null, order: 2 },
          {
            block_id: "block-1",
            type: "IMAGE",
            data: { title: "Hero" },
            order: 0,
          },
        ],
        files: [
          {
            file_id: "file-1",
            library_id: "manual-1",
            file_url: null,
            filename: null,
            type: null,
            locale: null,
            is_active: true,
          },
        ],
        available_locales: [],
        launch_date: "2026-08-12T09:45:12.345Z",
      },
      category: {},
    } as unknown as CmsProductDetailPayload;

    const state = initWizardState("edit", detail);

    expect(state).toMatchObject({
      productId: "product-1",
      name: { pt: "Amplificador &amp; Som", en: "Amplifier" },
      description: { pt: "Potência & áudio" },
      available_locales: ["pt", "en"],
      launch_date: "2026-08-12",
      launch_time: "06:45",
      launch_instant: "2026-08-12T09:45:12.345Z",
      isDirty: true,
    });
    expect(buildPayload(state, "PUBLISHED").launch_date).toBe(
      "2026-08-12T09:45:12.345Z",
    );
    expect(state.variations.map(({ id }) => id)).toEqual([
      "variant-1",
      "variant-2",
    ]);
    expect(state.variations[1]?.specs[0]).toMatchObject({
      attribute_id: "power",
      group_id: "",
      value: { pt: "" },
      highlighted: true,
    });
    expect(state.images.map((image) => [image.id, image.preview_url])).toEqual([
      ["image-1", "/hero.webp"],
      ["image-2", ""],
    ]);
    expect(state.blocks.map((block) => [block.id, block.data])).toEqual([
      ["block-1", { title: "Hero" }],
      ["block-2", {}],
    ]);
    expect(state.files[0]).toMatchObject({
      id: "file-1",
      file_url: "",
      filename: undefined,
      type: "OTHER",
      locale: null,
    });
  });

  it("starts a create draft and derives a slug from translated product name", () => {
    const initial = initWizardState("create");
    expect(initial.available_locales).toEqual(["pt"]);
    expect(initial.variations).toEqual([
      { id: "variation-default", label: "1 Ohm", order: 0, specs: [] },
    ]);

    const named = wizardReducer(initial, {
      type: "patch_info",
      patch: {
        name: { pt: "", en: "Amplifier 900" },
        available_locales: ["en"],
      },
    });
    expect(named.slug).toBe("amplifier-900");
    expect(named.isDirty).toBe(true);
    expect(selectProductSlug(named)).toBe("amplifier-900");
  });

  it("keeps an edited slug and resets dependent fields when category changes", () => {
    let state = initWizardState("create");
    state = {
      ...state,
      category_id: "old",
      line_id: "line",
      template_id: "template",
    };
    state = wizardReducer(state, {
      type: "patch_info",
      patch: { slug: "custom-url", category_id: "new" },
    });
    state = wizardReducer(state, {
      type: "patch_info",
      patch: { name: { pt: "Outro" } },
    });

    expect(state.slug).toBe("custom-url");
    expect(state.slugTouched).toBe(true);
    expect(state.line_id).toBe("");
    expect(state.template_id).toBe("");
  });

  it("does not derive slugs while editing or clear selections for the same category", () => {
    const state = {
      ...initWizardState("edit"),
      name: { pt: "Nome antigo" },
      slug: "url-existente",
      category_id: "category-1",
      line_id: "line-1",
      template_id: "template-1",
    };

    const next = wizardReducer(state, {
      type: "patch_info",
      patch: { name: { pt: "Nome atualizado" }, category_id: "category-1" },
    });

    expect(next).toMatchObject({
      slug: "url-existente",
      line_id: "line-1",
      template_id: "template-1",
      isDirty: true,
    });
  });

  it("merges template specs into every variation while preserving existing values", () => {
    const first = newSpec(0, "old-group");
    first.attribute_id = "power";
    first.value = { pt: "3500W" };
    const second = { ...newVariation(2), id: "variant-2", specs: [first] };
    const state = {
      ...initWizardState("create"),
      variations: [{ ...second, id: "variant-2" }],
    };
    const next = wizardReducer(state, {
      type: "apply_template",
      templateId: "template-1",
      specs: [
        { ...newSpec(0, "audio"), attribute_id: "power" },
        { ...newSpec(1, "audio"), attribute_id: "impedance" },
      ],
    });

    expect(next.template_id).toBe("template-1");
    expect(
      next.variations[0].specs.map((spec) => [
        spec.attribute_id,
        spec.group_id,
        spec.order,
      ]),
    ).toEqual([
      ["power", "audio", 0],
      ["impedance", "audio", 1],
    ]);
    expect(next.variations[0].specs[0].value).toEqual({ pt: "3500W" });
  });

  it("supports collection editing, save state, and draft restoration", () => {
    const base = initWizardState("create");
    const file = {
      id: "file-1",
      library_id: "library-1",
      file_url: "/manual.pdf",
      type: "MANUAL" as const,
      is_active: true,
    };
    let state = wizardReducer(base, { type: "add_file", file });
    state = wizardReducer(state, { type: "toggle_file_active", id: file.id });
    expect(state.files[0].is_active).toBe(false);
    state = wizardReducer(state, { type: "remove_file", id: file.id });
    expect(state.files).toEqual([]);
    state = wizardReducer(state, {
      type: "insert_block",
      index: 99,
      block: { id: "block-1", type: "TEXT", data: {}, order: 8 },
    });
    expect(state.blocks[0].order).toBe(0);

    const saved = wizardReducer(state, {
      type: "mark_saved",
      productId: "product-1",
      status: "PUBLISHED",
      blocks: [],
      images: [],
      files: [],
    });
    expect(saved).toMatchObject({ productId: "product-1", isDirty: false });
    const restored = wizardReducer(saved, {
      type: "restore_draft",
      draft: draftOf(state),
    });
    expect(restored.isDirty).toBe(true);
    expect(restored.activeVariationId).toBe("variation-default");
  });

  it("selects a valid restored variation or retains the current one when the draft is empty", () => {
    const base = {
      ...initWizardState("edit"),
      activeVariationId: "removed-variation",
    };
    const firstVariation = {
      id: "restored-variation",
      label: "2 Ohm",
      order: 0,
      specs: [],
    };
    const withVariation = wizardReducer(base, {
      type: "restore_draft",
      draft: { ...draftOf(base), variations: [firstVariation] },
    });
    expect(withVariation.activeVariationId).toBe("restored-variation");

    const empty = wizardReducer(base, {
      type: "restore_draft",
      draft: { ...draftOf(base), variations: [] },
    });
    expect(empty.activeVariationId).toBe("removed-variation");
  });
});

describe("product wizard publishing", () => {
  it("combines the scheduled date and derives the requested status", () => {
    expect(combineLaunchDate("", "12:30")).toBeNull();
    expect(combineLaunchDate("2026-07-10", "")).toBe(
      "2026-07-10T03:00:00.000Z",
    );
    expect(deriveStatus("draft", null)).toBe("DRAFT");
    expect(deriveStatus("publish", "2099-01-01T00:00:00.000Z")).toBe(
      "PUBLISHED",
    );
    expect(deriveStatus("publish", null)).toBe("PUBLISHED");
  });

  it("builds payloads with only meaningful localized content and unique highlights", () => {
    const state = initWizardState("create");
    const spec = {
      ...newSpec(0, "audio"),
      attribute_id: "power",
      value: { pt: "3500 W" },
      description: { pt: "", en: "At 1 ohm" },
      highlighted: true,
    };
    state.name = { pt: "", en: "Amplifier 900" };
    state.available_locales = ["en", "en"];
    state.variations = [
      {
        id: "variation-new",
        label: "1 Ohm",
        order: 0,
        specs: [spec, { ...spec, id: "second" }],
      },
    ];
    state.description = { pt: "  ", en: "  " };
    state.sku = " SKU-1 ";
    state.app_store_url = " ";

    const payload = buildPayload(state, "PUBLISHED");
    expect(payload).toMatchObject({
      sku: "SKU-1",
      slug: "amplifier-900",
      description: undefined,
      app_store_url: null,
      available_locales: ["en"],
      highlight_attributes: ["power"],
    });
    expect(payload.variants?.[0].variant_id).toBeUndefined();
    expect(payload.variants?.[0].attributes[0].description).toEqual({
      pt: "",
      en: "At 1 ohm",
    });
    expect(publishedLocales(state)).toEqual(["en"]);
  });

  it("keeps persisted variant IDs and serializes populated optional product fields", () => {
    const state = {
      ...initWizardState("edit"),
      slug: "custom-slug",
      description: { pt: "Descrição" },
      category_id: "category-1",
      line_id: "line-1",
      template_id: "template-1",
      app_store_url: "https://apps.test/ios",
      play_store_url: "https://apps.test/android",
      variations: [
        {
          id: "variant-existing",
          label: "2 Ohms",
          order: 1,
          specs: [
            {
              ...newSpec(0, "audio"),
              attribute_id: "impedance",
              highlighted: false,
            },
            { ...newSpec(1, "audio"), attribute_id: "", highlighted: true },
          ],
        },
      ],
    };

    expect(buildPayload(state, "PUBLISHED")).toMatchObject({
      slug: "custom-slug",
      description: { pt: "Descrição" },
      category_id: "category-1",
      line_id: "line-1",
      template_id: "template-1",
      app_store_url: "https://apps.test/ios",
      play_store_url: "https://apps.test/android",
      highlight_attributes: [],
      variants: [
        {
          variant_id: "variant-existing",
          attributes: [{ attribute_id: "impedance", highlighted: false }],
        },
      ],
    });
  });

  it("checks spec group and template membership once per distinct issue", () => {
    const state = initWizardState("create");
    const missingGroup = { ...newSpec(0), attribute_id: "power" };
    const wrongGroup = { ...newSpec(1, "other"), attribute_id: "impedance" };
    state.variations = [
      { id: "v1", label: "1 Ohm", order: 0, specs: [missingGroup, wrongGroup] },
      { id: "v2", label: "2 Ohm", order: 1, specs: [missingGroup] },
    ];
    const layout = templateLayoutOf({
      groups: [
        { group_id: "audio", attributes: [{ attribute_id: "impedance" }] },
      ],
    } as never);

    expect(layout?.get("impedance")).toBe("audio");
    expect(
      findSpecIssues(state, {
        attributeName: (id) => id,
        templateLayout: layout,
        groupName: (id) => id,
      }),
    ).toEqual([
      '1 Ohm: defina o grupo de "power".',
      '1 Ohm: no template, "impedance" fica em "audio".',
      '2 Ohm: defina o grupo de "power".',
    ]);
    expect(templateLayoutOf()).toBeNull();
  });

  it("keeps export locales without Portuguese and handles missing launch dates", () => {
    const detail = {
      product: {
        name: { pt: "", en: "", es: "Amplificador" },
        available_locales: [],
        launch_date: null,
        variants: [],
        images: [],
        page_blocks: [],
        files: [],
      },
    } as unknown as CmsProductDetailPayload;

    const state = initWizardState("edit", detail);

    expect(state.available_locales).toEqual(["pt", "es"]);
    expect(state.launch_date).toBe("");
    expect(state.launch_time).toBe("");
    expect(state.slugTouched).toBe(false);
  });

  it("reports template membership issues only for assigned specification lines", () => {
    const state = initWizardState("create");
    state.variations = [
      {
        id: "v1",
        label: "1 Ohm",
        order: 0,
        specs: [
          { ...newSpec(0), attribute_id: "" },
          { ...newSpec(1, "audio"), attribute_id: "outside" },
          { ...newSpec(2, "audio"), attribute_id: "power" },
        ],
      },
      {
        id: "v2",
        label: "2 Ohm",
        order: 1,
        specs: [{ ...newSpec(0, "audio"), attribute_id: "outside" }],
      },
    ];
    const templateLayout = new Map([["power", "audio"]]);

    expect(
      findSpecIssues(state, {
        attributeName: (id) => id.toUpperCase(),
        templateLayout,
        groupName: (id) => id,
      }),
    ).toEqual([
      '1 Ohm: "OUTSIDE" não faz parte do template do produto.',
      '2 Ohm: "OUTSIDE" não faz parte do template do produto.',
    ]);
  });
});
