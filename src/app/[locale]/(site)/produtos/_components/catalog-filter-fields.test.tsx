import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogFilterFields } from "./catalog-filter-fields";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

describe("CatalogFilterFields", () => {
  it("keeps filter labels available without making them artificial tab stops", () => {
    render(
      <CatalogFilterFields
        activeCategory="todos"
        onCategoryChange={vi.fn()}
        activeLine="todas"
        onLineChange={vi.fn()}
        sort="relevance"
        onSortChange={vi.fn()}
        typeFilterOptions={[{ name: "Amplificadores", slug: "amplificadores" }]}
        productLines={[{ name: "Vulcan", slug: "vulcan" }]}
        showDiscontinued={false}
        onShowDiscontinuedChange={vi.fn()}
        showExport={false}
        onShowExportChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();

    const triggerTexts = [
      "showDiscontinued",
      "showExport",
      "Amplificadores",
      "Vulcan",
    ];
    triggerTexts.forEach((text) => {
      const trigger = screen.getByText(text).closest("span");
      expect(trigger).toBeVisible();
    });
  });
});
