import { rotateAccessTokenCookie } from "@/lib/api/auth-cookies";
import { refreshAccessToken } from "@/lib/api/refresh-access-token";
import { verifyAdminToken } from "@/lib/api/verify-admin-token";
import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { resolveRedirect } from "./lib/redirects/resolve";
import { adminPath } from "./lib/admin-url";

const handleLocale = createMiddleware(routing);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const response = new NextResponse(null, { status: 404 });
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  if (pathname === adminPath || pathname.startsWith(`${adminPath}/`)) {
    const internalPath =
      pathname === adminPath
        ? "/admin"
        : `/admin${pathname.slice(adminPath.length)}`;
    const publicAuthPaths = [
      "/admin/login",
      "/admin/setup",
      "/admin/esqueci-senha",
      "/admin/redefinir-senha",
      "/admin/ativar-conta",
    ];
    const isPublicAuthPage = publicAuthPaths.includes(internalPath);

    let refreshedAccessToken: string | null = null;
    if (!isPublicAuthPage) {
      const token = request.cookies.get("admin_token");
      const isValid =
        process.env.USE_MOCK_DATA === "1"
          ? Boolean(token?.value)
          : token
            ? await verifyAdminToken(token.value)
            : false;

      if (!isValid) {
        // The access token is short-lived; renew it silently while the
        // refresh token is still good instead of dropping the user's work.
        const refreshToken = request.cookies.get("admin_refresh_token")?.value;
        const accessToken = refreshToken
          ? await refreshAccessToken(refreshToken)
          : null;

        if (accessToken) {
          // Forward the new token to this request's server components too.
          request.cookies.set("admin_token", accessToken);
          refreshedAccessToken = accessToken;
        } else {
          const loginUrl = new URL(`${adminPath}/login`, request.url);
          loginUrl.searchParams.set("redirect", pathname);
          const response = NextResponse.redirect(loginUrl);
          response.headers.set("X-Robots-Tag", "noindex, nofollow");
          return response;
        }
      }
    }

    const rewritten = request.nextUrl.clone();
    rewritten.pathname = internalPath;
    const response = NextResponse.rewrite(
      rewritten,
      refreshedAccessToken
        ? { request: { headers: new Headers(request.headers) } }
        : undefined,
    );
    if (refreshedAccessToken) {
      rotateAccessTokenCookie(response, refreshedAccessToken);
    }
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (
      internalPath === "/admin/redefinir-senha" ||
      internalPath === "/admin/ativar-conta"
    ) {
      response.headers.set("Cache-Control", "no-store");
      response.headers.set("Referrer-Policy", "no-referrer");
    }
    return response;
  }

  // Legacy QR-code paths → 301 to the manual's current S3 URL. Runs before the
  // locale middleware; only exact registered paths redirect, everything else
  // falls through untouched.
  const target = await resolveRedirect(pathname, request.nextUrl.search);
  if (target) return NextResponse.redirect(target, 301);

  return handleLocale(request);
}

export const config = {
  matcher: [
    // Site routes — locale middleware + legacy redirect lookup.
    // Excludes infra paths and real static assets, but NOT `.pdf` (legacy QR
    // paths may end in `.pdf`), so those still reach the redirect resolver.
    "/((?!_next(?:/|$)|_vercel(?:/|$)|api(?:/|$)|admin(?:/|$)|figma-assets(?:/|$)|favicon\\.ico|.*\\.(?:js|css|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|txt|xml|json|map|xlsx)$).*)",
    // Keep the old internal route dark without intercepting APIs or assets.
    "/admin/:path*",
  ],
};
