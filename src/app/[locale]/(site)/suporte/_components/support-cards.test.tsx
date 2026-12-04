import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SupportCards } from "./support-cards";

vi.mock("@/components/page-icons/page-icon", () => ({
  PageIcon: () => <span aria-hidden="true" />,
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content: string }) => <span>{content}</span>,
}));

describe("SupportCards", () => {
  it("links meaningful localized cards to their inferred actions and omits blanks", () => {
    render(
      <SupportCards
        warrantyHref="/garantia"
        cards={[
          {
            title: "<strong>Manuais</strong>",
            description: "Baixe documentos",
          },
          { title: "Assistência autorizada", description: "Encontre oficinas" },
          { title: "Fale conosco", description: "Entre em contato" },
          { title: "Garantia", description: "Veja a cobertura" },
          {
            title: "Comprar",
            description: "Visite a loja",
            action: "CUSTOM_URL",
            href: "https://loja.example",
          },
          { title: "", description: "" },
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "Manuais" })).toHaveAttribute(
      "href",
      "#documentation",
    );
    expect(
      screen.getByRole("link", { name: "Assistência autorizada" }),
    ).toHaveAttribute("href", "#service-centers");
    expect(screen.getByRole("link", { name: "Fale conosco" })).toHaveAttribute(
      "href",
      "#contact",
    );
    expect(screen.getByRole("link", { name: "Garantia" })).toHaveAttribute(
      "href",
      "/garantia",
    );
    expect(screen.getByRole("link", { name: "Comprar" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.queryByRole("link", { name: "" })).not.toBeInTheDocument();
  });
});
