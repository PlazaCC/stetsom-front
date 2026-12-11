import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LocationMapStatusBadge, StatusBadge } from "./status-badge";

describe("shared CMS status badges", () => {
  it("maps known states, permits a custom label, and falls back for new values", () => {
    const { rerender } = render(
      <StatusBadge status="PUBLISHED" tooltip="Visível no site" />,
    );
    expect(screen.getByText("Publicado")).toBeInTheDocument();
    expect(screen.getByText("Visível no site")).toHaveClass("sr-only");
    rerender(<StatusBadge status="NEW_STATE" label="Em revisão" />);
    expect(screen.getByText("Em revisão")).toBeInTheDocument();
  });

  it.each([
    ["CONFIRMED", "No mapa"],
    ["APPROXIMATE", "Aproximado"],
    ["MISSING", "Sem dados"],
  ] as const)("describes the %s partner location state", (status, label) => {
    render(<LocationMapStatusBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(
      screen.getByText(
        /Localização confirmada|Sugestão do GeoNames|Sem coordenadas/,
      ),
    ).toHaveClass("sr-only");
  });
});
