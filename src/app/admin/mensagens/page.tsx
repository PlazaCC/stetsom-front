import { adminHref } from "@/lib/admin-url";
import { redirect } from "next/navigation";

export default function AdminMensagensPage() {
  redirect(adminHref("/admin/mensagens/contatos"));
}
