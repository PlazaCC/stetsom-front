import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { TemplateCreateAction } from "./template-create-action";

describe("TemplateCreateAction", () => {
  it("opens the template editor directly", () => {
    render(<TemplateCreateAction />);
    fireEvent.click(screen.getByRole("button", { name: "Novo template" }));
    expect(router.push).toHaveBeenCalledWith("/painel-web/templates/novo");
  });
});
