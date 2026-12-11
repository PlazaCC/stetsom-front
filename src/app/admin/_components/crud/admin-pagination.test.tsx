import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminPagination } from "./admin-pagination";

describe("AdminPagination", () => {
  it("omits pagination when all results fit on one page", () => {
    const { container } = render(
      <AdminPagination
        page={1}
        pageSize={10}
        total={10}
        onPageChange={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("shows a singular result count and disables navigation at the first page", () => {
    const onPageChange = vi.fn();
    render(
      <AdminPagination
        page={1}
        pageSize={1}
        total={2}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByText("2 itens")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Paginação" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Página anterior" }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("keeps every page available for short result sets and marks the current page", () => {
    const onPageChange = vi.fn();
    render(
      <AdminPagination
        page={2}
        pageSize={10}
        total={30}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByRole("button", { name: "Página 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    fireEvent.click(screen.getByRole("button", { name: "Página 3" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("condenses long page ranges and hides the result count when requested", () => {
    render(
      <AdminPagination
        page={5}
        pageSize={10}
        total={100}
        onPageChange={vi.fn()}
        hideCount
        className="custom-pagination"
      />,
    );

    expect(screen.queryByText("100 itens")).not.toBeInTheDocument();
    expect(screen.getAllByText("…")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Página 10" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toHaveClass("custom-pagination");
  });

  it("disables forward navigation at the final page and renders an end range", () => {
    render(
      <AdminPagination
        page={10}
        pageSize={10}
        total={100}
        onPageChange={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Próxima página" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Página 1" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Página 10" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
