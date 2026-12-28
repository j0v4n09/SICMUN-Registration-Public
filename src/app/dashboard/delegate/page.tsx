import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getMyRegistration } from "@/actions/registration";
import { DelegateDashboard } from "@/features/dashboard/components/delegate-dashboard";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Delegate Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DelegateDashboardPage() {
  const { supabase, user } = await getCurrentUser();

  if (!user?.email) {
    redirect("/login?redirect=/dashboard/delegate");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, preferred_name")
    .eq("id", user.id)
    .maybeSingle();

  const registrationResult = await getMyRegistration();
  const registration = registrationResult.success
    ? registrationResult.data
    : null;

  const profileName =
    profile?.preferred_name ||
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") ||
    user.email.split("@")[0] ||
    "Delegate";

  if (!registrationResult.success) {
    return (
      <div className="min-h-[100dvh] bg-background px-4 py-16">
        <div className="mx-auto max-w-3xl rounded-[2rem] border border-destructive/20 bg-destructive/5 p-8">
          <h1 className="text-xl font-semibold">Dashboard unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {registrationResult.error}
          </p>
        </div>
      </div>
    );
  }

  return (
    <DelegateDashboard
      profileName={profileName}
      email={user.email}
      registration={registration}
    />
  );
}
