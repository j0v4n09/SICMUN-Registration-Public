import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getOpenCommittees } from "@/actions/registration";
import {
  getSponsorSchoolDetail,
  getSponsorSchools,
} from "@/actions/schools";
import { listSchoolAssignmentSlots } from "@/actions/school-assignments";
import { SponsorDashboard } from "@/features/dashboard/components/sponsor-dashboard";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sponsor Dashboard",
};

export const dynamic = "force-dynamic";

export default async function SponsorDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ school?: string }>;
}) {
  const { user } = await getCurrentUser();

  if (!user?.email) {
    redirect("/login?redirect=/dashboard/sponsor");
  }

  const params = await searchParams;
  const schoolsResult = await getSponsorSchools();

  if (!schoolsResult.success) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-[2rem] border border-destructive/20 bg-destructive/5 p-8">
          <h1 className="text-xl font-semibold">Sponsor dashboard unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {schoolsResult.error}
          </p>
        </div>
      </div>
    );
  }

  if (schoolsResult.data.length === 0) {
    redirect("/register?path=school");
  }

  const selectedSchoolId =
    params.school &&
    schoolsResult.data.some((school) => school.id === params.school)
      ? params.school
      : schoolsResult.data[0]!.id;

  const selectedSchool = schoolsResult.data.find(
    (school) => school.id === selectedSchoolId,
  )!;

  const [detailResult, committeesResult, slotsResult] = await Promise.all([
    getSponsorSchoolDetail(selectedSchoolId),
    getOpenCommittees(selectedSchool.conference),
    listSchoolAssignmentSlots(selectedSchoolId),
  ]);

  const committees = committeesResult.success ? committeesResult.data : [];
  const assignmentSlots = slotsResult.success ? slotsResult.data : [];

  return (
    <div className="min-h-[100dvh] bg-background">
      <SponsorDashboard
        email={user.email}
        schools={schoolsResult.data}
        selectedSchoolId={selectedSchoolId}
        committees={committees}
        assignmentSlots={assignmentSlots}
        detail={detailResult.success ? detailResult.data : null}
      />
    </div>
  );
}
