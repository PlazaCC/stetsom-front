import { fireEvent, render, screen } from "@testing-library/react";
import type { Category } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { TemplateCreateAction } from "./template-create-action";

function category(id: string, name: string): Category {
  return {
    id,
    name: { pt: name },
    slug: { pt: id },
    lines: [],
    order: 0,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

describe("TemplateCreateAction", () => {
  it("opens a category picker and navigates to the matching template form", () => {
    render(
      <TemplateCreateAction
        categories={[
          category("audio", "Amplificadores"),
          category("speakers", "Alto-falantes"),
        ]}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Novo template" });
    fireEvent.click(trigger);
    expect(
      screen.getByRole("group", { name: "Escolha a categoria" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Amplificadores" }));

    expect(router.push).toHaveBeenCalledWith(
      "/admin/categorias/audio/templates/novo",
    );
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("disables creation without categories and closes the picker on Escape", () => {
    const { rerender } = render(<TemplateCreateAction categories={[]} />);
    expect(
      screen.getByRole("button", { name: "Novo template" }),
    ).toBeDisabled();

    rerender(
      <TemplateCreateAction
        categories={[category("audio", "Amplificadores")]}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Novo template" });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(
      screen.queryByRole("group", { name: "Escolha a categoria" }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
