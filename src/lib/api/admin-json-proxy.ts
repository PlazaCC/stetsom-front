import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getCmsApiBaseUrl,
  readUpstreamError,
  toErrorResponse,
  unauthorizedResponse,
} from "./route-utils";

interface ProxyAdminJsonOptions {
  endpoint: string;
  fallbackCode: string;
  fallbackMessage: string;
  successStatus?: number;
}

/** Keep dedicated CMS upload routes thin while centralizing authenticated JSON transport. */
export async function proxyAdminJsonRequest(
  request: Request,
  {
    endpoint,
    fallbackCode,
    fallbackMessage,
    successStatus = 200,
  }: ProxyAdminJsonOptions,
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("admin_token")?.value;
    if (!token) return unauthorizedResponse();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          error: {
            code: "BAD_REQUEST",
            message: "O conteúdo enviado não é um JSON válido.",
          },
        },
        { status: 400 },
      );
    }

    const upstream = await fetch(getCmsApiBaseUrl() + endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (!upstream.ok) {
      const error = await readUpstreamError(
        upstream,
        fallbackCode,
        fallbackMessage,
      );
      return NextResponse.json({ error }, { status: upstream.status });
    }

    return NextResponse.json(await upstream.json(), { status: successStatus });
  } catch (error) {
    return toErrorResponse(error);
  }
}
