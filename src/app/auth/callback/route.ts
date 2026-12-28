import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProfileRoleFromDatabase } from "@/lib/db/get-profile-role";
import { resolveUserRole } from "@/lib/supabase/get-profile-role";
import { getAppOrigin } from "@/lib/app-url";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const origin = getAppOrigin();

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      if (
        typeof next === "string" &&
        next.startsWith("/") &&
        !next.startsWith("//")
      ) {
        return NextResponse.redirect(`${origin}${next}`);
      }

      const userId = data.user?.id;
      let path = "/dashboard/delegate";
      if (userId) {
        const role =
          (await getProfileRoleFromDatabase(userId)) ??
          (await resolveUserRole(supabase, userId));
        if (role === "admin") path = "/dashboard/admin";
        else if (role === "sponsor") path = "/dashboard/sponsor";
      }

      return NextResponse.redirect(`${origin}${path}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
