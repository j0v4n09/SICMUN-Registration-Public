import { getCurrentUser } from "@/lib/supabase/server";
import { getProfileRoleFromDatabase } from "@/lib/db/get-profile-role";
import { resolveUserRole } from "@/lib/supabase/get-profile-role";
import { SiteHeader } from "@/components/layout/site-header";

export async function SiteHeaderServer() {
  const { supabase, user } = await getCurrentUser();

  let dashboardHref = "/dashboard/delegate";
  let dashboardRole: "admin" | "sponsor" | "delegate" = "delegate";
  let displayName: string | null = null;

  if (user) {
    const role =
      (await getProfileRoleFromDatabase(user.id)) ??
      (await resolveUserRole(supabase, user.id));

    if (role === "admin") {
      dashboardHref = "/dashboard/admin";
      dashboardRole = "admin";
    } else if (role === "sponsor") {
      dashboardHref = "/dashboard/sponsor";
      dashboardRole = "sponsor";
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("first_name, preferred_name")
      .eq("id", user.id)
      .maybeSingle();

    displayName =
      profile?.preferred_name ||
      profile?.first_name ||
      user.email?.split("@")[0] ||
      null;
  }

  return (
    <SiteHeader
      user={
        user
          ? {
              email: user.email ?? "",
              displayName: displayName ?? "",
              dashboardHref,
              dashboardRole,
            }
          : null
      }
    />
  );
}
