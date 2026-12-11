import { proxyAdminJsonRequest } from "@/lib/api/admin-json-proxy";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return proxyAdminJsonRequest(request, {
    endpoint: "/api/upload",
    fallbackCode: "UPLOAD_PRESIGN_FAILED",
    fallbackMessage: "Falha ao gerar URL de upload.",
  });
}
