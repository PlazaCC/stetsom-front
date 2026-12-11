import type {
  PublicCategory,
  PublicConfig,
  PublicLegalPageListItem,
} from "@/api/stetsom/model";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { getSocialIconClass } from "@/lib/social-icons";
import { Logo } from "./logo";

interface FooterProps {
  // Resolved by SiteLayout from GET /api/config/public. Default covers the
  // case where the admin hasn't uploaded a CMS logo for this locale yet.
  logoDark?: string;
  // Social profile URLs from the CMS config. Only filled entries are rendered.
  socials?: PublicConfig["social_links"];
  // Published legal pages (slug + locale-resolved title) from the API.
  legalPages?: PublicLegalPageListItem[];
  productCategories?: PublicCategory[];
}

export default async function Footer({
  logoDark = "/logo-pt-br-white.svg",
  socials,
  legalPages = [],
  productCategories = [],
}: FooterProps = {}) {
  const t = await getTranslations("Footer");
  const year = new Date().getFullYear();

  const socialLinks = (socials ?? [])
    .map(({ name, url, icon }) => ({
      label: name.trim(),
      href: url.trim(),
      icon,
    }))
    .filter(
      (social) =>
        social.label && social.href && getSocialIconClass(social.icon),
    );

  const productLinks = productCategories.slice(0, 8).map((category) => ({
    id: category.id,
    label: category.name,
    href: {
      pathname: "/produtos/[category]",
      params: { category: category.slug },
    } as const,
  }));
  const footerColumns = [
    {
      id: "company",
      title: t("company"),
      links: [
        { id: "about", label: t("about"), href: { pathname: "/sobre" } },
        {
          id: "products",
          label: t("products"),
          href: { pathname: "/produtos" },
        },
        { id: "support", label: t("support"), href: { pathname: "/suporte" } },
        {
          id: "warranty",
          label: t("warranty"),
          href: { pathname: "/suporte" },
        },
      ],
    },
    {
      id: "products",
      title: t("products"),
      links: [
        {
          id: "all-products",
          label: t("allProducts"),
          href: { pathname: "/produtos" },
        },
        ...productLinks,
      ],
    },
    {
      id: "support",
      title: t("support"),
      links: [
        { id: "help", label: t("helpCenter"), href: { pathname: "/suporte" } },
        {
          id: "warranty",
          label: t("warranty"),
          href: { pathname: "/suporte" },
        },
        { id: "manuals", label: t("manuals"), href: { pathname: "/suporte" } },
        {
          id: "centers",
          label: t("authorizedCenters"),
          href: { pathname: "/suporte" },
        },
        { id: "contact", label: t("contact"), href: { pathname: "/suporte" } },
      ],
    },
  ] as const;

  const legalLinks = legalPages.map((page) => ({
    id: page.href ?? page.slug,
    analyticsId: page.slug,
    label: page.title,
    href:
      page.kind === "LINK"
        ? page.href
        : ({ pathname: "/legal/[slug]", params: { slug: page.slug } } as const),
    external: page.kind === "LINK",
  }));

  return (
    <footer className="bg-footer" data-analytics-section="footer">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-9 px-5 py-6 lg:px-42.5">
        <div className="flex flex-col gap-9 lg:flex-row lg:flex-wrap lg:justify-between">
          <div className="max-w-63.25">
            <Logo
              src={logoDark}
              width={239}
              height={48}
              className="object-contain"
            />
            <p className="mt-4 text-sm text-text-subtle-dark">
              {t("description")}
            </p>

            {socialLinks.length > 0 && (
              <div className="mt-4 flex items-center gap-3">
                {socialLinks.map(({ label, href, icon }, index) => (
                  <a
                    key={label}
                    href={href}
                    data-analytics-id={`footer-social-${label.toLowerCase()}`}
                    data-analytics-position={index + 1}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-9 w-9 items-center justify-center rounded border border-white/10 text-text-subtle-dark transition-colors hover:text-white"
                  >
                    <span
                      aria-hidden="true"
                      className={getSocialIconClass(icon)}
                    />
                  </a>
                ))}
              </div>
            )}
          </div>

          {footerColumns.map(({ id: columnId, title, links }) => (
            <div key={columnId} className="flex min-w-32 flex-col gap-3">
              <span className="mb-1 font-sans text-base font-medium text-white uppercase">
                {title}
              </span>
              {links.map(({ id, label, href }, index) => (
                <Link
                  key={id}
                  href={href}
                  data-analytics-id={`footer-${columnId}-${id}`}
                  data-analytics-position={index + 1}
                  className="text-base text-text-subtle-dark transition-colors hover:text-white hover:underline"
                >
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
          <span className="text-sm font-medium text-text-subtle-dark">
            {t("copyright", { year })}
          </span>

          {legalLinks.length > 0 && (
            <div className="flex flex-wrap items-center gap-y-1 text-sm font-medium text-text-subtle-dark">
              {legalLinks.map(
                ({ id, analyticsId, label, href, external }, index) => (
                  <div key={id} className="flex items-center">
                    {index > 0 ? <span className="px-2">|</span> : null}
                    {external ? (
                      <a
                        href={href as string}
                        data-analytics-id={`footer-legal-${analyticsId}`}
                        data-analytics-position={index + 1}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors hover:text-white"
                      >
                        {label}
                      </a>
                    ) : (
                      <Link
                        href={href as never}
                        data-analytics-id={`footer-legal-${analyticsId}`}
                        data-analytics-position={index + 1}
                        className="transition-colors hover:text-white"
                      >
                        {label}
                      </Link>
                    )}
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
