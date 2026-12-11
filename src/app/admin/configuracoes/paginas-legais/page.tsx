import { adminHref } from "@/lib/admin-url";
import { redirect } from "next/navigation";

export default function Page() {
  redirect(adminHref("/admin/paginas-legais"));
}
