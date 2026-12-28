import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { previewInvite } from "@/actions/invites";
import {
  getMyRegistration,
  getOpenCommittees,
  getRegistrationFeeCents,
} from "@/actions/registration";
import { DelegateRegistrationWizard } from "@/features/registration/components/delegate-registration-wizard";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { getCurrentUser } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Accept Invitation",
};

export const dynamic = "force-dynamic";

export default async function InviteRegistrationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const inviteResult = await previewInvite(token);

  if (!inviteResult.success) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
        <div className="panel w-full max-w-lg p-8 text-center">
          <h1 className="font-heading text-2xl text-foreground">
            Invitation unavailable
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{inviteResult.error}</p>
          <Button className="mt-6" asChild>
            <Link href="/">Back home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const invite = inviteResult.data;

  if (invite.status !== "active") {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
        <div className="panel w-full max-w-lg p-8 text-center">
          <h1 className="font-heading text-2xl text-foreground">
            Invitation {invite.status}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Contact your school sponsor for a new invitation link.
          </p>
          <Button className="mt-6" asChild>
            <Link href="/">Back home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { user } = await getCurrentUser();

  if (!user?.email) {
    redirect(
      `/login?redirect=${encodeURIComponent(`/register/invite/${token}`)}`,
    );
  }

  if (
    invite.assignedEmail &&
    invite.assignedEmail.toLowerCase() !== user.email.toLowerCase()
  ) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
        <div className="panel w-full max-w-lg p-8 text-center">
          <h1 className="font-heading text-2xl text-foreground">Wrong account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This invitation is assigned to {invite.assignedEmail}. Sign in with
            that email to continue.
          </p>
          <Button className="mt-6" asChild>
            <Link href="/login">Switch account</Link>
          </Button>
        </div>
      </div>
    );
  }

  const [committeesResult, registrationResult, feeCents] = await Promise.all([
    getOpenCommittees(invite.conference),
    getMyRegistration(),
    getRegistrationFeeCents({
      conference: invite.conference,
      path: "delegation",
    }),
  ]);

  const committees = committeesResult.success ? committeesResult.data : [];
  const registration = registrationResult.success
    ? registrationResult.data
    : null;

  return (
    <div className="min-h-[100dvh] bg-background">
      <div className="border-b border-border/60 bg-card/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <SicmunLogo href="/" size="sm" />
          <p className="hidden text-sm text-muted-foreground sm:block">
            Expires {formatDate(invite.expiresAt)}
          </p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <DelegateRegistrationWizard
          mode="delegation"
          userEmail={user.email}
          initialCommittees={committees}
          initialFeeCents={feeCents}
          existing={registration}
          inviteToken={token}
          lockedConference={invite.conference}
          lockedSchoolName={invite.schoolName}
        />
      </div>
    </div>
  );
}
