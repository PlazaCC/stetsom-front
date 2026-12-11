"use client";
import { adminHref } from "@/lib/admin-url";

import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

export function TemplateCreateAction() {
  const router = useRouter();
  return (
    <Button
      type="button"
      onClick={() => router.push(adminHref("/admin/templates/novo"))}
      size="md"
    >
      <Plus className="size-4" />
      Novo template
    </Button>
  );
}
