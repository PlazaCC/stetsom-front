import {
  getCmsApiBaseUrl,
  readUpstreamError,
  toErrorResponse,
} from "@/lib/api/route-utils";
import { createCmsBffHeaders } from "@/lib/api/cms-bff-headers";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function noStoreError(error: unknown) {
  const response = toErrorResponse(error);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: Request) {
  if (process.env.USE_MOCK_DATA === "1") {
    return NextResponse.json(
      { available: false, codeReady: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const base = getCmsApiBaseUrl();
    const upstream = await fetch(`${base}/api/auth/setup-status`, {
      headers: createCmsBffHeaders(request),
      cache: "no-store",
      redirect: "error",
    });
    return NextResponse.json(await upstream.json(), {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return noStoreError(error);
  }
}

export async function POST(request: Request) {
  if (process.env.USE_MOCK_DATA === "1") {
    return NextResponse.json(
      {
        error: {
          code: "NOT_CONFIGURED",
          message: "Setup indisponível no modo de demonstração.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const base = getCmsApiBaseUrl();
    const upstream = await fetch(`${base}/api/auth/setup`, {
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
        "Não foi possível concluir a configuração.",
      );
      return NextResponse.json(
        { error },
        {
          status: upstream.status,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }
    return new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return noStoreError(error);
  }
}
