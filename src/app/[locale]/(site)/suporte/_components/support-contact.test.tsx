import { render, screen } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";
import { SupportContact } from "./support-contact";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/section-label", () => ({
  SectionLabel: ({ label, title }: { label: string; title: string }) => (
    <header>
      <p>{label}</p>
      <h2>{title}</h2>
    </header>
  ),
}));
vi.mock("@/components/ui/public-empty-state", () => ({
  PublicEmptyState: ({
    title,
    description,
  }: {
    title: string;
    description: string;
  }) => (
    <div role="status">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  ),
}));
vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content?: string }) => <p>{content}</p>,
}));
vi.mock("@/components/ui/whatsapp-icon", () => ({
  WhatsAppIcon: () => <span aria-hidden="true">WhatsApp</span>,
}));
vi.mock("react-qr-code", () => ({
  default: ({ value }: { value: string }) => (
    <output aria-label="QR code">{value}</output>
  ),
}));
vi.mock("./contact-form", () => ({
  ContactForm: ({
    departments,
    privacyPolicySlug,
  }: {
    departments: unknown[];
    privacyPolicySlug?: string;
  }) => (
    <output aria-label="Formulário de contato">
      {departments.length}:{privacyPolicySlug}
    </output>
  ),
}));

const contact = {
  label: "Fale conosco",
  title: "Como podemos ajudar?",
  description: "Conte com nosso time.",
};

describe("SupportContact", () => {
  it("links each available contact method and builds the WhatsApp QR from normalized digits", () => {
    render(
      <SupportContact
        contact={contact}
        contactInfo={{
          phone: "+55 (11) 3333-4444",
          email: "suporte@example.test",
          whatsapp: "+55 (11) 99999-0000",
        }}
        departments={[]}
        privacyPolicySlug="privacidade"
      />,
    );

    expect(
      screen.getByRole("link", { name: /\+55 \(11\) 3333-4444/ }),
    ).toHaveAttribute("href", "tel:+55 (11) 3333-4444");
    expect(
      screen.getByRole("link", { name: /suporte@example\.test/ }),
    ).toHaveAttribute("href", "mailto:suporte@example.test");
    const whatsapp = screen.getByRole("link", {
      name: /\+55 \(11\) 99999-0000/,
    });
    expect(whatsapp).toHaveAttribute("href", "https://wa.me/5511999990000");
    expect(whatsapp).toHaveAttribute("target", "_blank");
    expect(whatsapp).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByLabelText("QR code")).toHaveTextContent(
      "https://wa.me/5511999990000",
    );
    expect(
      screen.queryByRole("heading", { name: "emptyInfoTitle" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Formulário de contato")).toHaveTextContent(
      "0:privacidade",
    );
  });

  it("trims blank contact values and shows an empty state when no method is configured", () => {
    const { rerender } = render(
      <SupportContact
        contact={contact}
        contactInfo={{ phone: "  ", email: "" }}
        departments={[]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "emptyInfoTitle" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("QR code")).not.toBeInTheDocument();

    rerender(
      <SupportContact
        contact={contact}
        contactInfo={{ email: "help@example.test" }}
        departments={[]}
      />,
    );
    expect(
      screen.queryByRole("heading", { name: "emptyInfoTitle" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /help@example\.test/ }),
    ).toHaveAttribute("href", "mailto:help@example.test");
  });
});
