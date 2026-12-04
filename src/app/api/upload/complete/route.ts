import { proxyAdminJsonRequest } from "@/lib/api/admin-json-proxy";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return proxyAdminJsonRequest(request, {
    endpoint: "/api/upload/complete",
    fallbackCode: "UPLOAD_COMPLETE_FAILED",
    fallbackMessage: "Falha ao registrar upload.",
    successStatus: 201,
  });
}
