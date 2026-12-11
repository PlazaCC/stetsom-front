import { createCmsBffHeaders } from "@/lib/api/cms-bff-headers";
import {
  getCmsApiBaseUrl,
  readUpstreamError,
  toErrorResponse,
} from "@/lib/api/route-utils";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (process.env.USE_MOCK_DATA === "1") {
    return NextResponse.json(
      {
        error: {
          code: "NOT_CONFIGURED",
          message: "Autenticação indisponível no modo de demonstração.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const upstream = await fetch(
      `${getCmsApiBaseUrl()}/api/auth/validate-invitation`,
      {
        method: "POST",
        headers: createCmsBffHeaders(request, "application/json"),
        body: await request.text(),
        cache: "no-store",
        redirect: "error",
      },
    );
    if (!upstream.ok) {
      const error = await readUpstreamError(
        upstream,
        "NOT_FOUND",
        "Link inválido ou expirado.",
      );
      return NextResponse.json(
        { error },
        {
          status: upstream.status,
          headers: {
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
            "X-Robots-Tag": "noindex, nofollow",
          },
        },
      );
    }
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (error) {
    const response = toErrorResponse(error);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
}
