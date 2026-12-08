import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  submit: vi.fn(),
  recordSiteEvent: vi.fn(),
  result: { ok: true } as Record<string, unknown>,
}));
vi.mock("./actions", () => ({ submitContact: mocks.submit }));
vi.mock("@/lib/analytics", () => ({ recordSiteEvent: mocks.recordSiteEvent }));
vi.mock("next-intl", () => ({
  useTranslations: () =>
    Object.assign((key: string) => key, {
      rich: (
        _key: string,
        values: { privacyLink: (chunks: React.ReactNode) => React.ReactNode },
      ) => <>{values.privacyLink("política de privacidade")}</>,
    }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
  }: React.PropsWithChildren<{
    href: { pathname: string; params: { slug: string } };
  }>) => <a href={`${href.pathname}/${href.params.slug}`}>{children}</a>,
}));

import { ContactForm } from "./contact-form";

const departments = [
  { slug: "vendas", label: "Vendas" },
  { slug: "suporte", label: "Suporte" },
] as never[];

describe("ContactForm", () => {
  beforeEach(() => {
    mocks.submit.mockReset().mockImplementation(async () => mocks.result);
    mocks.recordSiteEvent.mockReset();
    mocks.result = { ok: true };
  });

  it("submits the selected department and shows a success state with send-again action", async () => {
    render(
      <ContactForm departments={departments} privacyPolicySlug="privacidade" />,
    );
    fireEvent.change(screen.getByLabelText("sectorLabel"), {
      target: { value: "suporte" },
    });
    fireEvent.change(screen.getByLabelText("nameLabel"), {
      target: { value: "Ana" },
    });
    fireEvent.change(screen.getByLabelText("emailLabel"), {
      target: { value: "ana@example.com" },
    });
    fireEvent.change(screen.getByLabelText("phoneLabel"), {
      target: { value: "11999990000" },
    });
    fireEvent.change(screen.getByLabelText("messageLabel"), {
      target: { value: "Preciso de ajuda" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    expect(
      screen.getByRole("link", { name: "política de privacidade" }),
    ).toHaveAttribute("href", "/legal/[slug]/privacidade");
    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    await waitFor(() =>
      expect(mocks.submit).toHaveBeenCalledWith({
        name: "Ana",
        email: "ana@example.com",
        phone: "11999990000",
        subject: "Contato via site - Ana",
        message: "Preciso de ajuda",
        department: "suporte",
        privacy_accepted: true,
      }),
    );
    expect(await screen.findByText("successTitle")).toBeInTheDocument();
    expect(mocks.recordSiteEvent.mock.calls).toEqual([
      ["form_start", { source: "contact" }],
      ["form_attempt", { department: "suporte", source: "contact" }],
      ["form_submit", { department: "suporte", source: "contact" }],
    ]);
    expect(JSON.stringify(mocks.recordSiteEvent.mock.calls)).not.toMatch(
      /Ana|ana@example\.com|11999990000|Preciso de ajuda/,
    );
    fireEvent.click(screen.getByRole("button", { name: "sendAnother" }));
    expect(screen.getByLabelText("nameLabel")).toBeInTheDocument();
  });

  it("uses the general route when there are no departments and surfaces validation errors", async () => {
    mocks.result = {
      ok: false,
      code: "VALIDATION_ERROR",
      fields: {
        name: "required",
        email: "invalid",
        privacy_accepted: "required",
      },
    };
    render(<ContactForm departments={[]} />);
    fireEvent.change(screen.getByLabelText("nameLabel"), {
      target: { value: "Bia" },
    });
    fireEvent.change(screen.getByLabelText("emailLabel"), {
      target: { value: "bia@example.com" },
    });
    fireEvent.change(screen.getByLabelText("messageLabel"), {
      target: { value: "Olá" },
    });
    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    await waitFor(() =>
      expect(mocks.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          department: "geral",
          phone: undefined,
          privacy_accepted: false,
        }),
      ),
    );
    expect(await screen.findByText("errors.validation")).toBeInTheDocument();
    expect(screen.getAllByRole("alert")).toHaveLength(3);
    expect(mocks.recordSiteEvent.mock.calls).toEqual([
      ["form_start", { source: "contact" }],
      ["form_attempt", { department: "geral", source: "contact" }],
      [
        "form_error",
        {
          department: "geral",
          errorCode: "VALIDATION_ERROR",
          source: "contact",
        },
      ],
    ]);
    expect(JSON.stringify(mocks.recordSiteEvent.mock.calls)).not.toMatch(
      /Bia|bia@example\.com|Olá/,
    );
    fireEvent.change(screen.getByLabelText("emailLabel"), {
      target: { value: "bia@stetsom.com" },
    });
    expect(screen.getAllByRole("alert")).toHaveLength(2);
  });

  it.each([
    ["NETWORK_ERROR", "errors.network"],
    ["NOT_CONFIGURED", "errors.unavailable"],
    ["SERVICE_UNAVAILABLE", "errors.unavailable"],
    ["TOO_MANY_REQUESTS", "errors.rateLimit"],
    ["UNKNOWN", "errors.generic"],
  ])("shows the appropriate feedback for %s", async (code, message) => {
    mocks.result = { ok: false, code, fields: {} };
    render(<ContactForm departments={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});
