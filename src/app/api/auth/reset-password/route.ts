import { clearAuthCookies } from "@/lib/api/auth-cookies";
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
    const base = getCmsApiBaseUrl();
    const upstream = await fetch(`${base}/api/auth/reset-password`, {
      method: "POST",
      headers: createCmsBffHeaders(request, "application/json"),
      body: await request.text(),
      cache: "no-store",
      redirect: "error",
    });
    if (!upstream.ok) {
      const error = await readUpstreamError(
        upstream,
        "BAD_REQUEST",
        "Token inválido ou expirado.",
      );
      return NextResponse.json(
        { error },
        {
          status: upstream.status,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }
    const response = new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
    clearAuthCookies(response);
    return response;
  } catch (error) {
    return toErrorResponse(error);
  }
}
