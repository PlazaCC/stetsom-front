"use client";

import { usePathname } from "next/navigation";
import { internalAdminPath } from "@/lib/admin-url";
import { AdminPageLayout } from "@/app/admin/_components/crud/admin-page-layout";
import {
  AdminAnalyticsSkeleton,
  AdminDashboardSkeleton,
  AdminEditorFooterSkeleton,
  AdminFormSkeleton,
  AdminHealthSkeleton,
  AdminLibraryRouteSkeleton,
  AdminLoginSkeleton,
  AdminPageEditorSkeleton,
  AdminProductWizardFooterSkeleton,
  AdminProductWizardSkeleton,
  AdminRouteSkeleton,
  AdminStyleguideSkeleton,
} from "@/app/admin/_components/crud/admin-skeletons";

function isEditorRoute(pathname: string) {
  if (pathname.startsWith("/admin/configuracoes/")) return true;
  if (pathname === "/admin/templates/novo") return true;
  if (pathname === "/admin/parceiros/representantes/novo") return true;
  if (pathname === "/admin/parceiros/assistencias/novo") return true;
  if (/\/novo$/.test(pathname)) return true;
  if (/^\/admin\/paginas\/[^/]+$/.test(pathname)) return true;

  return [
    /^\/admin\/banners\/[^/]+$/,
    /^\/admin\/paginas-legais\/[^/]+$/,
    /^\/admin\/categorias\/[^/]+$/,
    /^\/admin\/templates\/[^/]+$/,
    /^\/admin\/parceiros\/representantes\/[^/]+$/,
    /^\/admin\/parceiros\/assistencias\/[^/]+$/,
    /^\/admin\/linhas\/[^/]+$/,
  ].some((pattern) => pattern.test(pathname));
}

export function AdminRouteLoading() {
  const pathname = internalAdminPath(usePathname() ?? "/admin");
  if (
    [
      "/admin/login",
      "/admin/setup",
      "/admin/esqueci-senha",
      "/admin/redefinir-senha",
      "/admin/ativar-conta",
    ].includes(pathname)
  )
    return <AdminLoginSkeleton />;
  if (pathname.startsWith("/admin/biblioteca")) {
    return (
      <AdminLibraryRouteSkeleton
        showFilters={pathname === "/admin/biblioteca"}
      />
    );
  }
  const isProductWizardRoute = /^\/admin\/produtos\/[^/]+$/.test(pathname);
  const isEditor = isEditorRoute(pathname);
  const isPageEditor = /^\/admin\/paginas\/[^/]+$/.test(pathname);
  const content =
    pathname === "/admin" ? (
      <AdminDashboardSkeleton />
    ) : pathname === "/admin/analytics" ? (
      <AdminAnalyticsSkeleton />
    ) : pathname === "/admin/saude" ? (
      <AdminHealthSkeleton />
    ) : pathname === "/admin/styleguide" ? (
      <AdminStyleguideSkeleton />
    ) : isPageEditor ? (
      <AdminPageEditorSkeleton />
    ) : isProductWizardRoute ? (
      <AdminProductWizardSkeleton />
    ) : isEditor ? (
      <AdminFormSkeleton />
    ) : (
      <AdminRouteSkeleton />
    );
  const footer = isProductWizardRoute ? (
    <AdminProductWizardFooterSkeleton />
  ) : isEditor ? (
    <AdminEditorFooterSkeleton />
  ) : pathname === "/admin/analytics" || pathname === "/admin/saude" ? (
    <AdminEditorFooterSkeleton back={false} />
  ) : undefined;

  return <AdminPageLayout footer={footer}>{content}</AdminPageLayout>;
}
