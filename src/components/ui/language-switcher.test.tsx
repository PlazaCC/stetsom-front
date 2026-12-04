import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "./language-switcher";

const mocks = vi.hoisted(() => ({
  pathname: "/produto/[slug]" as string,
  locale: "pt-BR" as string,
  params: {} as Record<string, string | string[]>,
  query: "ref=campaign" as string,
  replace: vi.fn(),
  categories: vi.fn(),
  legalPages: vi.fn(),
}));

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ replace: mocks.replace }),
}));
vi.mock("next/navigation", () => ({
  useParams: () => mocks.params,
  useSearchParams: () => new URLSearchParams(mocks.query),
}));
vi.mock("next-intl", () => ({
  useLocale: () => mocks.locale,
  useTranslations: () => (key: string) =>
    ({ label: "Idioma", "pt-BR": "Português", en: "English", es: "Español" })[
      key
    ] ?? key,
}));
vi.mock("@/api/stetsom/endpoints/categories-public/categories-public", () => ({
  getApiCategories: mocks.categories,
}));
vi.mock(
  "@/api/stetsom/endpoints/legal-pages-public/legal-pages-public",
  () => ({ getApiLegalPagesPublic: mocks.legalPages }),
);

beforeEach(() => {
  mocks.pathname = "/produto/[slug]";
  mocks.locale = "pt-BR";
  mocks.params = { slug: "amplificador" };
  mocks.query = "ref=campaign";
  mocks.replace.mockReset();
  mocks.categories.mockReset();
  mocks.legalPages.mockReset();
});

describe("LanguageSwitcher", () => {
  it("preserves the current product slug and query when changing language", () => {
    render(<LanguageSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: "Idioma" }));
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(mocks.replace).toHaveBeenCalledWith(
      {
        pathname: "/produto/[slug]",
        params: { slug: "amplificador" },
        query: { ref: "campaign" },
      },
      { locale: "en" },
    );
    expect(
      screen.queryByRole("button", { name: "English" }),
    ).not.toBeInTheDocument();
  });

  it("maps translated category and line slugs before navigating", async () => {
    mocks.pathname = "/produtos/[category]/[line]";
    mocks.params = { category: ["som"], line: ["amplificadores"] };
    mocks.categories.mockResolvedValue([
      {
        localized_slugs: {
          "pt-BR": "som",
          en: "audio",
          es: "audio-es",
          pt: "som",
        },
        lines: [
          {
            localized_slugs: {
              "pt-BR": "amplificadores",
              en: "amplifiers",
              es: "amplificadores-es",
              pt: "amplificadores",
            },
          },
        ],
      },
    ]);
    render(<LanguageSwitcher variant="dark" />);
    fireEvent.click(screen.getByRole("button", { name: "Idioma" }));
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith(
        {
          pathname: "/produtos/[category]/[line]",
          params: { category: "audio", line: "amplifiers" },
          query: { ref: "campaign" },
        },
        { locale: "en" },
      ),
    );
    expect(mocks.categories).toHaveBeenCalledWith({ locale: "pt" });
  });

  it("expands the mobile options inline and closes the menu when a language is chosen", () => {
    mocks.pathname = "/suporte";
    const onSelect = vi.fn();
    render(<LanguageSwitcher placement="inline" onSelect={onSelect} />);
    const trigger = screen.getByRole("button", { name: "Idioma" });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const options = document.getElementById(
      trigger.getAttribute("aria-controls")!,
    );
    expect(options).not.toHaveClass("absolute");
    fireEvent.click(screen.getByRole("button", { name: "Español" }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(mocks.replace).toHaveBeenCalledWith(
      { pathname: "/suporte", query: { ref: "campaign" } },
      { locale: "es" },
    );
  });

  it("uses the translated legal slug and leaves unsupported paths unchanged", async () => {
    mocks.pathname = "/legal/[slug]";
    mocks.params = { slug: "garantia" };
    mocks.legalPages.mockResolvedValue([
      { slug: "garantia", localized_slugs: { pt: "garantia", en: "warranty" } },
    ]);
    const { rerender } = render(<LanguageSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: "Idioma" }));
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith(
        {
          pathname: "/legal/[slug]",
          params: { slug: "warranty" },
          query: { ref: "campaign" },
        },
        { locale: "en" },
      ),
    );

    mocks.replace.mockReset();
    mocks.pathname = "/admin";
    rerender(<LanguageSwitcher />);
    fireEvent.click(screen.getByRole("button", { name: "Idioma" }));
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
