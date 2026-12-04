import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next-intl", () => ({
  useTranslations:
    () => (key: string, values?: Record<string, string | number>) =>
      values ? `${key}:${JSON.stringify(values)}` : key,
}));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/editor/block-text/rich-text", () => ({
  RichText: ({ content }: { content: string }) => <div>{content}</div>,
}));
vi.mock("@/components/ui/container", () => ({
  Container: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
}));
vi.mock("@/components/ui/public-empty-state", () => ({
  PublicEmptyState: ({ title }: { title: string }) => <div>{title}</div>,
}));
vi.mock("@/components/ui/section-label", () => ({
  SectionLabel: ({ label, title }: { label: string; title: string }) => (
    <header>
      <span>{label}</span>
      <h2>{title}</h2>
    </header>
  ),
}));

import { SupportDocumentation } from "./support-documentation";

const file = {
  asset_id: "asset-1",
  filename: "manual.pdf",
  file_url: "/files/manual.pdf",
  type: "MANUAL",
  size_bytes: 1024,
  product: { name: "Amplificador", sku: "ST-1" },
};

describe("SupportDocumentation", () => {
  it("keeps category, search, and pagination filters in support navigation", () => {
    render(
      <SupportDocumentation
        categories={[
          { category: "MANUAL", count: 2 },
          { category: "CATALOG", count: 1 },
        ]}
        files={[file]}
        currentPage={2}
        total={3}
        totalPages={4}
        activeCategory="MANUAL"
        searchQuery="som"
      />,
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "amplificador " },
    });
    fireEvent.submit(screen.getByRole("searchbox").closest("form")!);
    expect(router.push).toHaveBeenLastCalledWith(
      {
        pathname: "/suporte",
        query: { category: "MANUAL", q: "amplificador" },
      },
      { scroll: false },
    );

    fireEvent.click(screen.getByRole("button", { name: "category.catalog" }));
    expect(router.push).toHaveBeenLastCalledWith(
      {
        pathname: "/suporte",
        query: { category: "CATALOG", q: "som" },
      },
      { scroll: false },
    );
    fireEvent.click(screen.getByRole("button", { name: "paginationNext" }));
    expect(router.push).toHaveBeenLastCalledWith(
      {
        pathname: "/suporte",
        query: { page: "3", category: "MANUAL", q: "som" },
      },
      { scroll: false },
    );
  });

  it("clears category and search filters and presents file or empty states", () => {
    const view = render(
      <SupportDocumentation
        categories={[{ category: "MANUAL", count: 1 }]}
        files={[file]}
        currentPage={1}
        total={1}
        totalPages={1}
        activeCategory="MANUAL"
        searchQuery="manual"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "allCategories" }));
    expect(router.push).toHaveBeenLastCalledWith(
      { pathname: "/suporte", query: { q: "manual" } },
      { scroll: false },
    );
    expect(
      screen.getByRole("link", { name: "downloadLabel manual.pdf" }),
    ).toHaveAttribute("download", "manual.pdf");

    view.rerender(
      <SupportDocumentation
        categories={[]}
        files={[]}
        currentPage={1}
        total={0}
        totalPages={1}
        searchQuery=""
      />,
    );
    expect(screen.getByText("emptyTitle")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "allCategories" }),
    ).not.toBeInTheDocument();
  });
});
