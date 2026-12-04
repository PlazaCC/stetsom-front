import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogFilterFields } from "./catalog-filter-fields";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

describe("CatalogFilterFields", () => {
  it("keeps filter tooltips keyboard-focusable and opens them on focus", async () => {
    render(
      <CatalogFilterFields
        search=""
        onSearchChange={vi.fn()}
        onClose={vi.fn()}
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

    const triggerTexts = [
      "showDiscontinued",
      "showExport",
      "Amplificadores",
      "Vulcan",
    ];
    const triggers = triggerTexts.map((text) => {
      const trigger = screen.getByText(text).closest("span");
      expect(trigger).toHaveAttribute("tabindex", "0");
      return trigger;
    });

    fireEvent.focus(triggers[0]!);

    await waitFor(() => {
      const tooltip = document.querySelector('[data-slot="tooltip-content"]');
      expect(tooltip).toHaveAttribute("data-open", "");
      expect(tooltip).toHaveTextContent("showDiscontinued");
    });
  });
});
