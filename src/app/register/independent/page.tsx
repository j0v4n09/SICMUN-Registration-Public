import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getMyRegistration,
  getOpenCommittees,
  getRegistrationFeeCents,
} from "@/actions/registration";
import { DelegateRegistrationWizard } from "@/features/registration/components/delegate-registration-wizard";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { getCurrentUser } from "@/lib/supabase/server";
import { isConference, type Conference } from "@/lib/conferences";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Independent Delegate Registration",
};

export const dynamic = "force-dynamic";

export default async function IndependentRegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ conference?: string }>;
}) {
  const params = await searchParams;
  const { user } = await getCurrentUser();

  if (!user?.email) {
    const redirectTo =
      params.conference && isConference(params.conference)
        ? `/register/independent?conference=${params.conference}`
        : "/register?path=independent";
    redirect(`/login?redirect=${encodeURIComponent(redirectTo)}`);
  }

  const registrationResult = await getMyRegistration();
  const registration = registrationResult.success
    ? registrationResult.data
    : null;

  const conferenceParam = params.conference;
  const conferenceFromExisting =
    registration?.conference && registration.registrationType === "independent"
      ? registration.conference
      : null;
  const preferredConference: Conference | null =
    conferenceParam && isConference(conferenceParam)
      ? conferenceParam
      : conferenceFromExisting;

  if (!preferredConference) {
    redirect("/register?path=independent");
  }

  const conference = preferredConference;

  const [committeesResult, feeCents] = await Promise.all([
    getOpenCommittees(conference),
    getRegistrationFeeCents({ conference, path: "independent" }),
  ]);

  const committees = committeesResult.success ? committeesResult.data : [];

  return (
    <div className="min-h-[100dvh] bg-background">
      <div className="border-b border-border/60 bg-card/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <SicmunLogo href="/" size="sm" />
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/delegate">Dashboard</Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {!committeesResult.success || !registrationResult.success ? (
          <div className="rounded-[2rem] border border-destructive/20 bg-destructive/5 p-8">
            <h1 className="text-xl font-semibold">Unable to load registration</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {!committeesResult.success
                ? committeesResult.error
                : !registrationResult.success
                  ? registrationResult.error
                  : "Something went wrong."}
            </p>
          </div>
        ) : (
          <DelegateRegistrationWizard
            mode="independent"
            userEmail={user.email}
            initialCommittees={committees}
            initialFeeCents={feeCents}
            existing={registration}
            lockedConference={conference}
          />
        )}
      </div>
    </div>
  );
}
