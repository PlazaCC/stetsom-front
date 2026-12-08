import { describe, expect, it } from "vitest";
import {
  getExportGroupingOptions,
  getReportGroupingOptions,
} from "./analytics-catalog-utils";

const events = [
  {
    name: "search" as const,
    label: "Busca",
    description: "Busca enviada",
    unit: "busca",
    report: "Buscas",
    dimensions: ["term", "context", "deviceType", "campaign"],
  },
  {
    name: "material_download" as const,
    label: "Download de material",
    description: "Clique em um arquivo",
    unit: "clique",
    report: "Produtos e materiais",
    dimensions: [
      "productId",
      "materialType",
      "materialLocale",
      "deviceType",
      "campaign",
    ],
  },
];

describe("analytics catalog grouping options", () => {
  it("shows only dimensions supported by the selected report interaction", () => {
    const options = getReportGroupingOptions(events[0]);

    expect(options.map(({ value }) => value)).toEqual([
      "path",
      "locale",
      "term",
      "context",
      "deviceType",
      "campaign",
    ]);
  });

  it("intersects event dimensions for exports with several interactions", () => {
    const options = getExportGroupingOptions(events);

    expect(options.map(({ value }) => value)).toEqual([
      "day",
      "event",
      "path",
      "locale",
      "deviceType",
      "campaign",
    ]);
  });

  it("uses a business label for material language", () => {
    const options = getReportGroupingOptions(events[1]);

    expect(options).toContainEqual({
      value: "materialLocale",
      label: "Idioma do material",
    });
  });

  it("offers page sequences only for page-view reports and matching exports", () => {
    const pageViews = {
      name: "page_view" as const,
      label: "Visualização de página",
      description: "Uma visualização por navegação",
      unit: "visualização",
      report: "Audiência e navegação",
      dimensions: ["pageType", "contentId"],
    };

    expect(getReportGroupingOptions(pageViews)).toContainEqual({
      value: "sequence",
      label: "Sequência de páginas",
    });
    expect(
      getReportGroupingOptions(events[0]).map(({ value }) => value),
    ).not.toContain("sequence");
    expect(
      getExportGroupingOptions([pageViews]).map(({ value }) => value),
    ).toContain("sequence");
    expect(
      getExportGroupingOptions([pageViews, events[0]]).map(
        ({ value }) => value,
      ),
    ).not.toContain("sequence");
  });
});
