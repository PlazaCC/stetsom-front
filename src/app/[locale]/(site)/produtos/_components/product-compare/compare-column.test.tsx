import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ProductImage, PublicVariant } from "@/api/stetsom/model";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));
vi.mock("@/components/ui/select", () => {
  function SelectContent({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
  }
  function SelectItem({
    value,
    children,
  }: {
    value: string;
    children: React.ReactNode;
  }) {
    return <option value={value}>{children}</option>;
  }
  function Select({
    value,
    onValueChange,
    children,
  }: {
    value: string;
    onValueChange: (value: string | undefined) => void;
    children: React.ReactNode;
  }) {
    const content = React.Children.toArray(children).find(
      (child) => React.isValidElement(child) && child.type === SelectContent,
    );
    return (
      <select
        aria-label="compareVariant"
        value={value}
        onChange={(event) => onValueChange(event.target.value || undefined)}
      >
        {React.isValidElement<{ children?: React.ReactNode }>(content)
          ? content.props.children
          : null}
      </select>
    );
  }
  return {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger: () => null,
    SelectValue: () => null,
  };
});

import { CompareColumn } from "./compare-column";

const images: ProductImage[] = [
  {
    image_id: "later",
    library_id: "asset-later",
    image_url: "/later.webp",
    order: 2,
    is_highlight: false,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    image_id: "first",
    library_id: "asset-first",
    image_url: "/first.webp",
    order: 1,
    is_highlight: false,
    created_at: "2026-01-01T00:00:00.000Z",
  },
];

const variants: PublicVariant[] = [
  {
    variant_id: "v2",
    name: "Versão 2",
    order: 2,
    attributes: [
      {
        attribute_id: "power",
        attribute_name: "Potência",
        group_id: "electrical",
        group_name: "Elétricas",
        value: "2.000 W",
        order: 0,
        highlighted: false,
      },
    ],
  },
  {
    variant_id: "v1",
    name: "Versão 1",
    order: 1,
    attributes: [
      {
        attribute_id: "power",
        attribute_name: "Potência",
        group_id: "electrical",
        group_name: "Elétricas",
        value: "1.000 W",
        order: 0,
        highlighted: false,
      },
    ],
  },
];

describe("CompareColumn", () => {
  it("uses the first ordered image, switches variants, and keeps grouped specs visible", () => {
    const onReplace = vi.fn();
    render(
      <CompareColumn
        product={{
          slug: "amp-2000",
          name: "Amplificador 2000",
          category: "Amplificadores",
          images,
          variants,
        }}
        onReplace={onReplace}
      />,
    );

    expect(
      screen.getByRole("img", { name: "Amplificador 2000" }),
    ).toHaveAttribute("data-src", "/first.webp");
    expect(screen.getByText("Elétricas")).toBeInTheDocument();
    expect(screen.getByText("2.000 W")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox", { name: "compareVariant" }), {
      target: { value: "v1" },
    });
    expect(screen.getByText("1.000 W")).toBeInTheDocument();

    fireEvent.click(screen.getByTitle("compareReplace"));
    expect(onReplace).toHaveBeenCalledOnce();
  });

  it("shows a simple placeholder when the product has no image or variants", () => {
    render(
      <CompareColumn
        product={{
          slug: "amp-empty",
          name: "Amplificador sem mídia",
          category: "Amplificadores",
          images: [],
          variants: [],
        }}
        onReplace={vi.fn()}
      />,
    );

    expect(screen.getByText("Amplificador sem mídia")).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "compareVariant" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "Amplificador sem mídia" }),
    ).not.toBeInTheDocument();
  });
});
