import type {
  PublicConfig,
  PublicCategory,
  PublicLegalPageListItem,
} from "@/api/stetsom/model";
import { getApiConfigPublic } from "@/api/stetsom/server/config-public/config-public";
import { getApiLegalPagesPublic } from "@/api/stetsom/server/legal-pages-public/legal-pages-public";
import { getPublicCatalogCategories } from "@/lib/catalog/public-categories";
import { Header } from "@/components/ui/header";
import Footer from "@/components/ui/footer";
import { WarrantyFloat } from "@/components/ui/warranty-float";
import { toApiLocale } from "@/i18n/locale";
import { DEFAULT_BRAND_LOGOS } from "@/lib/brand";
import { getLocale } from "next-intl/server";
import { CookiePreferences } from "@/components/cookie-preferences";
import { SiteAnalytics } from "@/components/site-analytics";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const apiLocale = toApiLocale(locale);
  const [config, legalPages, productCategories] = await Promise.all([
    getApiConfigPublic({ locale: apiLocale }).catch(() => ({}) as PublicConfig),
    getApiLegalPagesPublic({ locale: apiLocale }).catch(
      () => [] as PublicLegalPageListItem[],
    ),
    getPublicCatalogCategories(apiLocale).catch(() => [] as PublicCategory[]),
  ]);

  const logoDark = config.logo_dark ?? DEFAULT_BRAND_LOGOS.onDark;
  const logoWhite = config.logo_white ?? DEFAULT_BRAND_LOGOS.onLight;

  return (
    <>
      <CookiePreferences />
      <SiteAnalytics />
      <Header
        logoDark={logoDark}
        logoWhite={logoWhite}
        whatsapp={config.company_whatsapp}
      />
      <main className="flex-1">{children}</main>
      <WarrantyFloat config={config.warranty_float} />
      <Footer
        logoDark={logoDark}
        socials={{
          instagram: config.social_instagram,
          facebook: config.social_facebook,
          youtube: config.social_youtube,
          linkedin: config.social_linkedin,
        }}
        legalPages={legalPages}
        productCategories={productCategories}
      />
    </>
  );
}
