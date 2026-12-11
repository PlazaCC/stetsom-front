import { adminHref } from "@/lib/admin-url";
import { redirect } from "next/navigation";

export default function AdminParceirosPage() {
  redirect(adminHref("/admin/parceiros/representantes"));
}
