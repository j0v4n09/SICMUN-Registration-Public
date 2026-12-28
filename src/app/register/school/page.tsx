import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSponsorSchools } from "@/actions/schools";
import { CreateSchoolForm } from "@/features/schools/components/create-school-form";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { getCurrentUser } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { isConference, type Conference } from "@/lib/conferences";

export const metadata: Metadata = {
  title: "School Delegation Registration",
};

export const dynamic = "force-dynamic";

export default async function SchoolRegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ conference?: string }>;
}) {
  const params = await searchParams;
  const conference: Conference | undefined =
    params.conference && isConference(params.conference)
      ? params.conference
      : undefined;

  const { user } = await getCurrentUser();

  if (!user) {
    const redirectTo = conference
      ? `/register/school?conference=${conference}`
      : "/register?path=school";
    redirect(`/login?redirect=${encodeURIComponent(redirectTo)}`);
  }

  if (!conference) {
    redirect("/register?path=school");
  }

  const schoolsResult = await getSponsorSchools();
  if (schoolsResult.success) {
    const existing = conference
      ? schoolsResult.data.find((school) => school.conference === conference)
      : schoolsResult.data[0];
    if (existing && conference) {
      redirect(`/dashboard/sponsor?school=${existing.id}`);
    }
    if (existing && !conference && schoolsResult.data.length > 0) {
      // Allow creating a second conference school from hub with ?conference=
      // Without a conference query, send returning sponsors to dashboard.
      redirect(`/dashboard/sponsor?school=${existing.id}`);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-background">
      <div className="border-b border-border/60 bg-card/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <SicmunLogo href="/" size="sm" />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/sponsor">Sponsor dashboard</Link>
          </Button>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <CreateSchoolForm
          lockedConference={conference}
          hasOtherDelegation={
            schoolsResult.success && schoolsResult.data.length > 0
          }
        />
      </div>
    </div>
  );
}
