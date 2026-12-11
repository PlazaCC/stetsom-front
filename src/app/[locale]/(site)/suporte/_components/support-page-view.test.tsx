import { render, screen } from "@testing-library/react";
import type React from "react";
import type { PageBlock } from "@/api/stetsom/model";
import { describe, expect, it, vi } from "vitest";
import { SupportPageView } from "./support-page-view";

vi.mock("../../_components/editable-section", () => ({
  EditableSection: ({
    target,
    editable,
    children,
  }: React.PropsWithChildren<{ target: string; editable: boolean }>) => (
    <section role="region" aria-label={target} data-editable={String(editable)}>
      {children}
    </section>
  ),
}));
vi.mock("./support-hero", () => ({
  SupportHero: ({ hero }: { hero: { image: string; title: string } }) => (
    <output aria-label="Hero de suporte">
      {hero.image}:{hero.title}
    </output>
  ),
}));
vi.mock("./support-cards", () => ({
  SupportCards: ({
    cards,
    warrantyHref,
  }: {
    cards: unknown[];
    warrantyHref?: string;
  }) => (
    <output aria-label="Cards">
      {cards.length}:{warrantyHref}
    </output>
  ),
}));
vi.mock("./support-contact", () => ({
  SupportContact: ({
    contactInfo,
    departments,
    privacyPolicySlug,
  }: {
    contactInfo: { email?: string };
    departments: unknown[];
    privacyPolicySlug?: string;
  }) => (
    <output aria-label="Contato">
      {contactInfo.email}:{departments.length}:{privacyPolicySlug}
    </output>
  ),
}));
vi.mock("./support-service-centers", () => ({
  SupportServiceCenters: ({
    serviceCenters,
  }: {
    serviceCenters: unknown[];
  }) => <output aria-label="Assistências">{serviceCenters.length}</output>,
}));
vi.mock("./support-documentation", () => ({
  SupportDocumentation: ({
    categories,
    files,
    currentPage,
    totalPages,
    activeCategory,
    searchQuery,
  }: {
    categories: unknown[];
    files: unknown[];
    currentPage: number;
    totalPages: number;
    activeCategory?: string;
    searchQuery: string;
  }) => (
    <output aria-label="Documentação">
      {categories.length}:{files.length}:{currentPage}/{totalPages}:
      {activeCategory}:{searchQuery}
    </output>
  ),
}));
vi.mock("../../_components/faq-section", () => ({
  FaqSection: ({ items }: { items: unknown[] }) => (
    <output aria-label="FAQ de suporte">{items.length}</output>
  ),
}));

const block = (section_id: string, data: Record<string, unknown>): PageBlock =>
  ({
    block_id: section_id,
    section_id,
    type: "TEXT",
    data,
    order: 0,
  }) as PageBlock;

const baseData = {
  blocks: [],
  serviceCenters: [],
  departments: [],
  faqItems: [],
  downloadCategories: [],
  downloads: [],
  downloadsPage: 1,
  downloadsTotal: 0,
  downloadsTotalPages: 1,
  downloadsQuery: "",
};

describe("SupportPageView", () => {
  it("renders enabled CMS sections with their current support data", () => {
    render(
      <SupportPageView
        editable
        analyticsContentId="cms-page:support-123"
        data={{
          ...baseData,
          blocks: [
            block("hero", {
              image_url: "/support.webp",
              title: "Conte com a gente",
            }),
            block("cards", { items: [{ id: "manual" }] }),
            block("contact", { email: "suporte@example.test" }),
            block("service_centers", { title: "Encontre uma assistência" }),
            block("documentation", { title: "Manuais" }),
            block("faq", { section: { title: "Dúvidas" } }),
          ],
          serviceCenters: [{ id: "center-1" }] as never[],
          departments: [{ id: "audio" }] as never[],
          faqItems: [{ id: "faq-1" }] as never[],
          downloadCategories: [{ category: "MANUAL", count: 1 }],
          downloads: [{ asset_id: "manual-1" }] as never[],
          downloadsPage: 2,
          downloadsTotal: 3,
          downloadsTotalPages: 2,
          downloadsCategory: "MANUAL",
          downloadsQuery: "produto",
          warrantyHref: "/garantia",
          privacyPolicySlug: "privacidade",
        }}
      />,
    );

    expect(
      document.querySelector("[data-analytics-content-id]"),
    ).toHaveAttribute("data-analytics-content-id", "cms-page:support-123");
    expect(screen.getByLabelText("Hero de suporte")).toHaveTextContent(
      "/support.webp:Conte com a gente",
    );
    expect(screen.getByLabelText("Cards")).toHaveTextContent("1:/garantia");
    expect(screen.getByLabelText("Contato")).toHaveTextContent(
      "suporte@example.test:1:privacidade",
    );
    expect(screen.getByLabelText("Assistências")).toHaveTextContent("1");
    expect(screen.getByLabelText("Documentação")).toHaveTextContent(
      "1:1:2/2:MANUAL:produto",
    );
    expect(screen.getByLabelText("FAQ de suporte")).toHaveTextContent("1");
    expect(screen.getAllByRole("region")).toHaveLength(6);
  });

  it("omits hidden sections, empty cards and supports the fallback hero image", () => {
    render(
      <SupportPageView
        data={{
          ...baseData,
          blocks: [
            block("hero", { hidden: true }),
            block("cards", { items: [] }),
            block("contact", { hidden: true }),
            block("service_centers", { hidden: true }),
            block("documentation", { hidden: true }),
            block("faq", { hidden: true }),
          ],
        }}
      />,
    );

    expect(screen.queryByLabelText("Hero de suporte")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Cards")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Contato")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Assistências")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Documentação")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("FAQ de suporte")).not.toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("uses the default hero art and renders optional sections with minimal CMS data", () => {
    render(
      <SupportPageView
        data={{
          ...baseData,
          blocks: [block("hero", {}), block("cards", { items: [{ id: "a" }] })],
        }}
      />,
    );

    expect(screen.getByLabelText("Hero de suporte")).toHaveTextContent(
      "/figma-assets/raw/fill_EPTO4T_3d86cd17.png:",
    );
    expect(screen.getByLabelText("Cards")).toHaveTextContent("1:");
  });
});
