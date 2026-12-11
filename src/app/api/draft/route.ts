import { unauthorizedResponse } from "@/lib/api/route-utils";
import { getPathname } from "@/i18n/navigation";
import { cookies, draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { adminPath } from "@/lib/admin-url";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;

  if (!token) {
    return unauthorizedResponse();
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  const exit = searchParams.get("exit") === "true";

  const draft = await draftMode();

  if (exit) {
    draft.disable();
    return NextResponse.redirect(new URL(`${adminPath}/produtos`, request.url));
  }

  if (!slug) {
    return NextResponse.json({ error: "slug is required" }, { status: 400 });
  }

  draft.enable();

  return NextResponse.redirect(
    new URL(
      `${getPathname({ locale: "pt-BR", href: { pathname: "/produto/[slug]", params: { slug } } })}?preview=true`,
      request.url,
    ),
  );
}
