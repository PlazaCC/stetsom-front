import Link from "next/link";
import type { ComponentProps } from "react";

import { buttonVariants } from "@/components/ui/button";

export function AdminPrimaryActionLink(
  props: Omit<ComponentProps<typeof Link>, "className">,
) {
  return <Link {...props} className={buttonVariants({ size: "md" })} />;
}
