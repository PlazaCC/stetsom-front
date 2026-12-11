import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PreviewPaginaPage from "./page";

const mocks = vi.hoisted(() => ({
  model: null as unknown,
  selection: null as unknown,
  emitIntent: vi.fn(),
}));
vi.mock("@/hooks/use-preview-frame", () => ({
  usePreviewFrame: () => ({
    model: mocks.model,
    selection: mocks.selection,
    emitIntent: mocks.emitIntent,
  }),
}));
vi.mock("@/app/[locale]/(site)/_components/home-page-view", () => ({
  HomePageView: () => (
    <section data-editor-target="section:hero">Hero da página</section>
  ),
}));
vi.mock("@/app/[locale]/(site)/_components/editable-section", () => ({
  EditableSection: ({ children }: { children: React.ReactNode }) => (
    <section data-editor-target="section:__warranty_float__">
      {children}
    </section>
  ),
}));
vi.mock("@/app/[locale]/(site)/sobre/_components/about-page-view", () => ({
  AboutPageView: () => (
    <section data-editor-target="section:about">Sobre</section>
  ),
}));
vi.mock("@/app/[locale]/(site)/suporte/_components/support-page-view", () => ({
  SupportPageView: () => (
    <section data-editor-target="section:support">Suporte</section>
  ),
}));
vi.mock("@/components/ui/warranty-float", () => ({
  WarrantyFloat: () => <button>Garantia</button>,
}));

beforeEach(() => {
  mocks.model = null;
  mocks.selection = null;
  mocks.emitIntent.mockReset();
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

describe("page preview frame", () => {
  it("shows a loading state until the preview model arrives", () => {
    render(<PreviewPaginaPage />);
    expect(screen.getByText("Carregando preview…")).toBeInTheDocument();
  });

  it("renders the home preview, marks the selected section and emits click intent", () => {
    mocks.model = { pageId: "home", data: { warrantyFloat: {} } };
    mocks.selection = "hero";
    render(<PreviewPaginaPage />);
    const hero = screen.getByText("Hero da página").closest("section")!;
    expect(hero).toHaveAttribute("data-editor-active", "true");
    expect(hero.scrollIntoView).toBeDefined();
    fireEvent.click(hero);
    expect(mocks.emitIntent).toHaveBeenCalledWith("hero");
    expect(screen.getByText("Garantia")).toBeInTheDocument();
  });

  it.each([
    ["about", "Sobre"],
    ["support", "Suporte"],
  ])("renders the %s page preview", (pageId, label) => {
    mocks.model = { pageId, data: {} };
    render(<PreviewPaginaPage />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("ignores invalid editor targets", () => {
    mocks.model = { pageId: "about", data: {} };
    render(<PreviewPaginaPage />);
    const root = screen.getByText("Sobre").parentElement!;
    root.dataset.editorTarget = "bad-target";
    fireEvent.click(root);
    expect(mocks.emitIntent).not.toHaveBeenCalled();
  });
});
