import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeaderServer } from "@/components/layout/site-header-server";
import { PortalContact } from "@/features/registration/components/portal-contact";
import { PortalIntro } from "@/features/registration/components/portal-intro";
import {
  RegistrationHub,
} from "@/features/registration/components/registration-hub";
import type { Conference } from "@/lib/conferences";
import type { RegistrationPath } from "@/lib/registration-path";
import { getProfileRoleFromDatabase } from "@/lib/db/get-profile-role";
import { getCurrentUser } from "@/lib/supabase/server";
import { resolveUserRole } from "@/lib/supabase/get-profile-role";

export async function PortalShell({
  initialConference,
  initialPath,
  basePath,
}: {
  initialConference?: Conference;
  initialPath?: RegistrationPath;
  basePath: "/" | "/register";
}) {
  const { supabase, user } = await getCurrentUser();

  let dashboardHref = "/dashboard/delegate";
  if (user) {
    const role =
      (await getProfileRoleFromDatabase(user.id)) ??
      (await resolveUserRole(supabase, user.id));

    if (role === "admin") dashboardHref = "/dashboard/admin";
    else if (role === "sponsor") dashboardHref = "/dashboard/sponsor";
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <SiteHeaderServer />
      <main className="flex-1">
        <PortalIntro
          isLoggedIn={Boolean(user)}
          dashboardHref={dashboardHref}
        />
        <RegistrationHub
          isLoggedIn={Boolean(user)}
          initialConference={initialConference}
          initialPath={initialPath}
          basePath={basePath}
        />
        <PortalContact />
      </main>
      <SiteFooter />
    </div>
  );
}
