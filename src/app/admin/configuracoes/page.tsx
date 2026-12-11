import { adminHref } from "@/lib/admin-url";
import { redirect } from "next/navigation";

export default function AdminConfiguracoesPage() {
  redirect(adminHref("/admin/configuracoes/identidade-visual"));
}
