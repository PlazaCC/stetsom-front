import { render, screen } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";
import { AboutPageSections } from "./about-page-sections";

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
vi.mock("./quality-section", () => ({
  QualitySection: ({
    section,
    values,
  }: {
    section: {
      fullVideoUrl?: string;
      backgroundVideoUrl?: string;
      posterUrl?: string;
    };
    values: unknown[];
  }) => (
    <output aria-label="Qualidade">
      {section.fullVideoUrl}:{section.backgroundVideoUrl}:{section.posterUrl}:
      {values.length}
    </output>
  ),
}));
vi.mock("./timeline-carousel", () => ({
  TimelineCarousel: ({ events }: { events: { year: string }[] }) => (
    <output aria-label="Linha do tempo">
      {events.map((event) => event.year).join(",")}
    </output>
  ),
}));
vi.mock("./our-foundations", () => ({
  OurFoundations: ({ bases }: { bases: unknown[] }) => (
    <output aria-label="Bases">{bases.length}</output>
  ),
}));
vi.mock("../../_components/social-feed", () => ({
  SocialFeed: ({
    section,
  }: {
    section: { handle: string; profileImageUrl?: string; posts: unknown[] };
  }) => (
    <output aria-label="Rede social">
      {section.handle}:{section.profileImageUrl}:{section.posts.length}
    </output>
  ),
}));
vi.mock("./our-factory", () => ({
  OurFactory: ({
    jobsCta,
  }: {
    jobsCta: { buttonText: string; buttonHref?: string };
  }) => (
    <output aria-label="Fábrica">
      {jobsCta.buttonText}:{jobsCta.buttonHref}
    </output>
  ),
}));

describe("AboutPageSections", () => {
  it("renders configured sections with localized video and mapped timeline data", () => {
    render(
      <AboutPageSections
        editable
        locale="en-US"
        quality={{
          video_url: "/loop.mp4",
          image_url: "/poster.webp",
          fullVideoLink: {
            pt: "https://youtube.com/watch?v=portuguese",
            en: "https://youtu.be/lmnopqrstuv",
          },
        }}
        values={{
          items: [{ icon: "bolt", title: "Valor", description: "Descrição" }],
          bases: [{ icon: "bolt", title: "Base", description: "Descrição" }],
        }}
        timeline={{
          events: [{ year: 1977, title: "Origem", description: "História" }],
        }}
        social={{
          handle: "@stetsom",
          profile_image_url: "/profile.webp",
          posts: [{ id: "post", media_url: "/post.webp", date: "2026-01-01" }],
        }}
        factory={{ buttonLabel: "Trabalhe conosco", buttonHref: "/carreiras" }}
      />,
    );

    expect(screen.getByLabelText("Qualidade")).toHaveTextContent(
      "https://youtu.be/lmnopqrstuv:/loop.mp4:/poster.webp:1",
    );
    expect(screen.getByLabelText("Linha do tempo")).toHaveTextContent("1977");
    expect(screen.getByLabelText("Bases")).toHaveTextContent("1");
    expect(screen.getByLabelText("Rede social")).toHaveTextContent(
      "@stetsom:/profile.webp:1",
    );
    expect(screen.getByLabelText("Fábrica")).toHaveTextContent(
      "Trabalhe conosco:/carreiras",
    );
    expect(screen.getAllByRole("region")).toHaveLength(5);
  });

  it("hides empty or disabled sections and falls back to the Portuguese video", () => {
    const { rerender } = render(
      <AboutPageSections
        locale="es-ES"
        quality={{
          video_url: "/loop.mp4",
          fullVideoLink: {
            pt: "https://youtube.com/watch?v=abcdefghijk",
            es: "https://example.com/invalid-video",
          },
        }}
        values={{
          hidden: true,
          bases: [{ icon: "bolt", title: "Base", description: "x" }],
        }}
        timeline={{ events: [] }}
        social={{ handle: "" }}
        factory={{ hidden: true }}
      />,
    );

    expect(screen.getByLabelText("Qualidade")).toHaveTextContent(
      "https://youtube.com/watch?v=abcdefghijk:/loop.mp4::0",
    );
    expect(screen.queryByLabelText("Linha do tempo")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Bases")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Rede social")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Fábrica")).not.toBeInTheDocument();

    rerender(
      <AboutPageSections
        locale="pt-BR"
        quality={{ hidden: true, image_url: "/hidden.webp" }}
        values={{}}
        timeline={{
          hidden: true,
          events: [{ year: "2020", title: "x", description: "x" }],
        }}
        social={{ hidden: true, handle: "@hidden" }}
        factory={{ hidden: true }}
      />,
    );
    expect(screen.queryByLabelText("Qualidade")).not.toBeInTheDocument();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});
