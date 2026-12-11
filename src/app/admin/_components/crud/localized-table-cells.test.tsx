import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  LocaleFlagsCell,
  localizedName,
  populatedLocales,
} from "./localized-table-cells";

describe("localized table cells", () => {
  it("uses the first populated translation when Portuguese is missing", () => {
    const name = { pt: "  ", en: "Power", es: "Potencia" };

    expect(localizedName(name)).toBe("Power");
    expect(populatedLocales(name)).toEqual(["en", "es"]);
  });

  it("renders standardized flags for populated locales", () => {
    render(<LocaleFlagsCell locales={["pt-BR", "en", "es"]} />);

    expect(
      screen.getByRole("img", {
        name: "Idiomas: Português, Inglês, Espanhol",
      }),
    ).toBeInTheDocument();
  });

  it("treats an empty legacy banner locale list as all languages", () => {
    render(<LocaleFlagsCell locales={[]} emptyMeansAll />);

    expect(
      screen.getByRole("img", {
        name: "Idiomas: Português, Inglês, Espanhol",
      }),
    ).toBeInTheDocument();
  });
});
