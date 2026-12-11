/**
 * Generic BFF passthrough for the Orval-generated client.
 *
 * Forwards /api/bff/<path> to the upstream API, using /health/<path> for
 * health routes and /api/<path> for other resources. The admin_token HttpOnly
 * cookie is injected as a Bearer header.
 * This keeps the JWT off the browser while letting the generated React Query
 * hooks call a single, future-proof endpoint (no per-resource route maps).
 *
 * Auth flows (login / refresh / logout) are NOT handled here — they use the
 * dedicated /api/auth/* routes that manage the HttpOnly cookies.
 */
import { handleMockRequest } from "@/lib/mock/handlers";
import type { PostApiUsersInvitations200 } from "@/api/stetsom/model";
import {
  getCmsApiBaseUrl,
  sanitizeUpstreamError,
  toErrorResponse,
} from "@/lib/api/route-utils";
import * as Sentry from "@sentry/nextjs";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_MULTIPART_BODY_BYTES = 10_000_000;

// Response headers worth forwarding back to the browser.
const FORWARDED_HEADERS = [
  "content-disposition",
  "x-request-id",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "retry-after",
] as const;

async function handle(
  request: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  try {
    const { path } = await ctx.params;
    const isInvitation = path[0] === "users" && path[1] === "invitations";

    // Reject path traversal
    if (path.some((seg) => seg === ".." || seg === ".")) {
      return NextResponse.json(
        { error: { code: "BAD_REQUEST", message: "Caminho inválido." } },
        { status: 400 },
      );
    }

    if (process.env.USE_MOCK_DATA === "1") {
      if (request.method === "GET" || request.method === "HEAD") {
        const mock = handleMockRequest(path, request.nextUrl.searchParams);
        if (mock !== null) return NextResponse.json(mock);
        return NextResponse.json(
          {
            error: {
              code: "MOCK_NOT_FOUND",
              message:
                "Este recurso não está disponível no modo de demonstração.",
            },
          },
          { status: 404 },
        );
      }
      if (isInvitation) {
        if (request.method === "POST" && path.length === 2) {
          const invitation: PostApiUsersInvitations200 = {
            activationUrl: "https://example.invalid/painel-web/ativar-conta",
            expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
          };
          return NextResponse.json(invitation, {
            headers: { "Cache-Control": "no-store" },
          });
        }
        if (request.method === "DELETE" && path.length === 3) {
          return new NextResponse(null, { status: 204 });
        }
      }
      // Mutations are no-ops in mock mode so the UI doesn't show error toasts.
      return NextResponse.json({ _mock: true }, { status: 200 });
    }

    const base = getCmsApiBaseUrl();
    const search = request.nextUrl.search;
    const apiPath =
      path[0] === "health"
        ? `/health/${path.slice(1).join("/")}`
        : `/api/${path.join("/")}`;
    const upstreamUrl = `${base}${apiPath}${search}`;

    const token = (await cookies()).get("admin_token")?.value;

    const headers: Record<string, string> = { Accept: "application/json" };
    const acceptLanguage = request.headers.get("accept-language");
    if (acceptLanguage) headers["Accept-Language"] = acceptLanguage;
    const contentType = request.headers.get("content-type");
    if (contentType) headers["Content-Type"] = contentType;
    if (token) headers.Authorization = `Bearer ${token}`;

    const hasBody = !["GET", "HEAD"].includes(request.method);
    const isMultipart = contentType?.includes("multipart/form-data") ?? false;
    const contentLength = request.headers.get("content-length");
    if (
      hasBody &&
      isMultipart &&
      contentLength &&
      Number(contentLength) > MAX_MULTIPART_BODY_BYTES
    ) {
      return NextResponse.json(
        {
          error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "O arquivo é muito grande.",
          },
        },
        { status: 413 },
      );
    }

    // Keep multipart uploads streaming through the BFF. The upstream multipart
    // limits remain the final guard when the client omits Content-Length.
    const body = hasBody
      ? isMultipart
        ? request.body
        : await request.text()
      : undefined;

    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body,
      ...(isMultipart ? { duplex: "half" as const } : {}),
      cache: "no-store",
    });

    if (upstream.status >= 500) {
      Sentry.logger.error("BFF upstream request failed", {
        http_method: request.method,
        http_status_code: upstream.status,
        request_path: apiPath,
      });
    }

    // 204/205/304 carry no body. Building a Response with a body (even "") for
    // these statuses throws "null body status cannot have body", which would
    // surface as a spurious 500 even though the upstream op succeeded (e.g. a
    // successful DELETE returning 204).
    if (
      upstream.status === 204 ||
      upstream.status === 205 ||
      upstream.status === 304
    ) {
      const empty = new NextResponse(null, { status: upstream.status });
      for (const h of FORWARDED_HEADERS) {
        const v = upstream.headers.get(h);
        if (v) empty.headers.set(h, v);
      }
      return empty;
    }

    const resContentType = upstream.headers.get("content-type") ?? "";
    const isJson = resContentType.includes("application/json");

    // Preserve the upstream body shape: JSON stays JSON, anything else is
    // passed through as raw bytes — never decoded as text, which would corrupt
    // binary downloads such as the XLSX spec sheets.
    const response = isJson
      ? NextResponse.json(
          upstream.status >= 400
            ? sanitizeUpstreamError(await upstream.json().catch(() => null))
            : await upstream.json().catch(() => null),
          { status: upstream.status },
        )
      : new NextResponse(await upstream.arrayBuffer(), {
          status: upstream.status,
          headers: resContentType
            ? { "Content-Type": resContentType }
            : undefined,
        });

    for (const h of FORWARDED_HEADERS) {
      const v = upstream.headers.get(h);
      if (v) response.headers.set(h, v);
    }
    if (isInvitation) response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const PUT = handle;
export const DELETE = handle;
