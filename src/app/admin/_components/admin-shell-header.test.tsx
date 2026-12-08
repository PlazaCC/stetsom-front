import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  pathname: "/admin/produtos/sku-42",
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
vi.mock("./crud/admin-tabs", () => ({
  AdminTabs: ({ items }: { items: { href: string; label: string }[] }) => (
    <nav aria-label="Navegação de produtos">
      {items.map((item) => (
        <a key={item.href} href={item.href}>
          {item.label}
        </a>
      ))}
    </nav>
  ),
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
  state.pathname = "/admin/produtos/sku-42";
  state.labels = {};
  state.stepTabs = null;
});

describe("AdminShellHeader", () => {
  it("shows a runtime product title and hierarchical breadcrumb", () => {
    state.labels = { "/admin/produtos/sku-42": "Amplificador 800W" };
    render(<AdminShellHeader className="editor-header" />);

    expect(
      screen.getByRole("heading", { name: "Amplificador 800W" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Produtos" })).toHaveAttribute(
      "href",
      "/admin/produtos",
    );
  });

  it("shows route tabs when the active route config provides them", () => {
    state.pathname = "/admin/mensagens/contatos";
    render(<AdminShellHeader />);
    expect(
      screen.getByRole("navigation", { name: "Navegação de produtos" }),
    ).toBeInTheDocument();
  });

  it("prefers stateful wizard tabs over route tabs and forwards step selection", () => {
    state.pathname = "/admin/mensagens/contatos";
    const onSelect = vi.fn();
    state.stepTabs = { steps: ["Geral", "Mídia"], activeIndex: 0, onSelect };
    render(<AdminShellHeader />);

    expect(
      screen.getByRole("navigation", { name: "Etapas do editor" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Navegação de produtos" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mídia" }));
    expect(onSelect).toHaveBeenCalledWith(1);
  });

  it("renders nothing for unmapped admin routes", () => {
    state.pathname = "/admin/nao-existe";
    const { container } = render(<AdminShellHeader />);
    expect(container).toBeEmptyDOMElement();
  });
});
