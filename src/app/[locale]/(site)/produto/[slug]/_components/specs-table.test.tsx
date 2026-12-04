import { fireEvent, render, screen } from "@testing-library/react";
import type { PublicVariant } from "@/api/stetsom/model";
import type { SpecSection } from "@/lib/specs/table";
import { describe, expect, it, vi } from "vitest";
import { SpecsTable } from "./specs-table";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock("motion/react", () => ({
  AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
  motion: {
    div: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
  },
}));
vi.mock("@/components/ui/spec-value", () => ({
  SpecValue: ({ entries }: { entries: { title: string }[] }) => (
    <span>
      {entries
        .map((entry) => entry.title)
        .filter(Boolean)
        .join(", ")}
    </span>
  ),
}));

const variants = [
  {
    variant_id: "one-ohm",
    name: "1 Ohm",
    order: 0,
    attributes: [
      { attribute_id: "power", group_id: "audio", value: "100 W", order: 0 },
    ],
  },
  {
    variant_id: "two-ohm",
    name: "2 Ohm",
    order: 1,
    attributes: [
      { attribute_id: "power", group_id: "audio", value: "150 W", order: 0 },
    ],
  },
] as unknown as PublicVariant[];

const sections: SpecSection[] = [
  {
    group_id: "audio",
    group_name: "Potência e áudio",
    rows: [{ attribute_id: "power", attribute_name: "Potência" }],
  },
  {
    group_id: null,
    rows: [{ attribute_id: "impedance", attribute_name: "Impedância" }],
  },
];

describe("SpecsTable", () => {
  it("shows grouped specs and lets mobile readers switch between variants", () => {
    render(<SpecsTable variants={variants} sections={sections} editable />);

    expect(screen.getAllByText("Potência e áudio")).toHaveLength(2);
    expect(screen.getAllByText("Potência")).toHaveLength(2);
    expect(
      document.querySelector(
        '[data-editor-target="specs:one-ohm:audio:power"]',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "specsNextVariant" }));
    expect(screen.getAllByText("2 Ohm")).toHaveLength(2);
    expect(screen.getAllByText("150 W")).toHaveLength(2);
    fireEvent.click(
      screen.getByRole("button", { name: "specsPreviousVariant" }),
    );
    expect(screen.getAllByText("1 Ohm")).toHaveLength(2);
  });

  it("renders legacy ungrouped sections without a section heading", () => {
    render(
      <SpecsTable
        variants={variants.slice(0, 1)}
        sections={[{ group_id: null, rows: [{ attribute_id: "power" }] }]}
      />,
    );

    expect(screen.getAllByText("power")).toHaveLength(2);
    expect(screen.queryByText("otherSpecs")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "specsNextVariant" }),
    ).not.toBeInTheDocument();
  });
});
