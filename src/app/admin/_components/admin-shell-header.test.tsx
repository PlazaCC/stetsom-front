import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  pathname: "/painel-web/produtos/sku-42",
  labels: {} as Record<string, string>,
  stepTabs: null as {
    steps: string[];
    activeIndex: number;
    onSelect: (index: number) => void;
  } | null,
}));

vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }));
vi.mock("./admin-route-meta", () => ({
  useRouteLabels: () => state.labels,
  useHeaderStepTabs: () => state.stepTabs,
  useHeaderToolbar: () => null,
}));
vi.mock("./crud/admin-wizard-tabs", () => ({
  AdminWizardTabs: ({
    tabs,
    activeIndex,
    onSelect,
  }: {
    tabs: { label: string }[];
    activeIndex: number;
    onSelect: (index: number) => void;
  }) => (
    <nav aria-label="Etapas do editor">
      {tabs.map((tab, index) => (
        <button
          key={tab.label}
          type="button"
          aria-current={activeIndex === index ? "step" : undefined}
          onClick={() => onSelect(index)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  ),
}));

import { AdminShellHeader } from "./admin-shell-header";

beforeEach(() => {
  state.pathname = "/painel-web/produtos/sku-42";
  state.labels = {};
  state.stepTabs = null;
});

describe("AdminShellHeader", () => {
  it("shows a runtime product title and hierarchical breadcrumb", () => {
    state.labels = { "/painel-web/produtos/sku-42": "Amplificador 800W" };
    render(<AdminShellHeader className="editor-header" />);

    expect(
      screen.getByRole("heading", { name: "Amplificador 800W" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toHaveTextContent("Amplificador 800W");
    expect(screen.getByRole("link", { name: "Produtos" })).toHaveAttribute(
      "href",
      "/painel-web/produtos",
    );
  });

  it("uses the breadcrumb instead of route tabs for sibling pages", () => {
    state.pathname = "/painel-web/mensagens/contatos";
    render(<AdminShellHeader />);
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: /Navegação/ })).toBeNull();
  });

  it("shows stateful wizard tabs and forwards step selection", () => {
    state.pathname = "/painel-web/mensagens/contatos";
    const onSelect = vi.fn();
    state.stepTabs = { steps: ["Geral", "Mídia"], activeIndex: 0, onSelect };
    render(<AdminShellHeader />);

    expect(
      screen.getByRole("navigation", { name: "Etapas do editor" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mídia" }));
    expect(onSelect).toHaveBeenCalledWith(1);
  });

  it("renders nothing for unmapped admin routes", () => {
    state.pathname = "/painel-web/nao-existe";
    const { container } = render(<AdminShellHeader />);
    expect(container).toBeEmptyDOMElement();
  });
});
