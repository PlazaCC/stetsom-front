import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ADMIN_PAGE_CONTENT_PADDING_NO_TOP,
  AdminPageHeader,
  AdminPageLayout,
} from "./admin-page-layout";

describe("AdminPageLayout", () => {
  it("keeps header and footer visible around the scrollable editor body", () => {
    const { container } = render(
      <AdminPageLayout
        header={<button type="button">Salvar</button>}
        footer={<p>Rascunho</p>}
      >
        <h1>Editar página</h1>
      </AdminPageLayout>,
    );

    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Editar página" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Rascunho")).toBeInTheDocument();
    expect(container.querySelectorAll(".overflow-y-auto")).toHaveLength(1);
    expect(container.querySelector(".overflow-y-auto")).toHaveClass(
      "px-4",
      "lg:px-11.75",
    );
  });

  it("supports compact content spacing and wrapper overrides", () => {
    const { container } = render(
      <AdminPageLayout
        contentClassName={ADMIN_PAGE_CONTENT_PADDING_NO_TOP}
        className="custom-layout"
      >
        Corpo
      </AdminPageLayout>,
    );

    expect(container.firstElementChild).toHaveClass("custom-layout");
    expect(container.querySelector(".overflow-y-auto")).toHaveClass(
      "pb-4",
      "lg:pb-7.25",
    );
    expect(screen.getByText("Corpo")).toBeInTheDocument();
  });
});

describe("AdminPageHeader", () => {
  it("omits an empty header and aligns optional toolbar with the primary action", () => {
    const { rerender } = render(<AdminPageHeader />);
    expect(document.querySelector("body > div > div")).toBeNull();

    rerender(
      <AdminPageHeader
        toolbar={<input aria-label="Filtrar registros" />}
        action={<button type="button">Novo registro</button>}
      />,
    );

    expect(
      screen.getByRole("textbox", { name: "Filtrar registros" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Novo registro" }),
    ).toBeInTheDocument();
  });
});
