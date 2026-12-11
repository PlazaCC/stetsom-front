import { getCmsApiBaseUrl, toErrorResponse } from "@/lib/api/route-utils";
import { createCmsBffHeaders } from "@/lib/api/cms-bff-headers";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (process.env.USE_MOCK_DATA === "1") {
    return NextResponse.json(
      {
        message:
          "Se esse e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.",
      },
      { status: 202, headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const base = getCmsApiBaseUrl();
    const upstream = await fetch(`${base}/api/auth/forgot-password`, {
      method: "POST",
      headers: createCmsBffHeaders(request, "application/json"),
      body: await request.text(),
      cache: "no-store",
      redirect: "error",
    });
    return NextResponse.json(await upstream.json(), {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
