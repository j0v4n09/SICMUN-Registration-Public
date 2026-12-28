import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminSchoolDetail } from "@/actions/admin";
import {
  listAllocatableCountriesForSchool,
  listSchoolAssignmentSlots,
} from "@/actions/school-assignments";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { AdminSchoolSlotsPanel } from "@/features/admin/components/admin-school-slots-panel";
import { SchoolRosterDirectory } from "@/features/admin/components/school-roster-directory";
import { Button } from "@/components/ui/button";
import { conferenceLabel } from "@/lib/conferences";
import { registrationStatusLabel } from "@/lib/payment-status";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  formatSponsorContactLine,
  normalizeSponsorContacts,
} from "@/lib/sponsor-contacts";
import { PaymentStatusBadge } from "@/components/payment/payment-status-badge";

export const metadata: Metadata = { title: "School roster" };
export const dynamic = "force-dynamic";

const COLUMNS = [
  "Name",
  "Email",
  "Grade",
  "Experience",
  "Dietary",
  "Status",
  "Prefs",
  "Created",
];

const EXPORT_COLUMNS = [
  "Name",
  "Preferred name",
  "Email",
  "Phone",
  "Grade",
  "Experience",
  "Dietary restrictions",
  "Emergency contact",
  "Emergency phone",
  "Status",
  "Committee preferences",
  "Created",
];

export default async function AdminSchoolDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [result, slotsResult, allocatableResult] = await Promise.all([
    getAdminSchoolDetail(id),
    listSchoolAssignmentSlots(id),
    listAllocatableCountriesForSchool(id),
  ]);

  if (!result.success) {
    if (result.error === "School not found") notFound();
    return (
      <AdminShell activePath="/dashboard/admin/schools">
        <p className="text-sm text-destructive">{result.error}</p>
      </AdminShell>
    );
  }

  const { school, sponsor, delegates, payments } = result.data;
  const details = (school.registrationDetails ?? {}) as {
    openToOnlineCommittees?: boolean;
    questionsConcerns?: string | null;
    experience?: {
      beginner?: number;
      intermediate?: number;
      advanced?: number;
    };
    preferredLanguage?: string;
    sponsorNames?: unknown;
    sponsorsAttending?: number;
    mediaPolicyAcknowledged?: boolean;
  };
  const sponsorNames = normalizeSponsorContacts(details.sponsorNames);
  const experience = details.experience;
  const location = [school.city, school.state, school.country]
    .filter(Boolean)
    .join(", ");
  const slots = slotsResult.success ? slotsResult.data : [];
  const allocatable = allocatableResult.success ? allocatableResult.data : [];
  const paidCents = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amountCents, 0);
  const openCents = payments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + p.amountCents, 0);

  const rows = delegates.map((d) => [
    `${d.firstName} ${d.lastName}`,
    d.email,
    d.grade ?? "",
    d.experienceLevel ?? "",
    d.dietaryRestrictions ?? "",
    registrationStatusLabel(d.registrationStatus),
    d.preferences.map((p) => `${p.rank}. ${p.committeeName}`).join("; "),
    formatDate(d.createdAt),
  ]);

  const exportRows = delegates.map((d) => [
    `${d.firstName} ${d.lastName}`,
    d.preferredName ?? "",
    d.email,
    d.phone ?? "",
    d.grade ?? "",
    d.experienceLevel ?? "",
    d.dietaryRestrictions ?? "",
    d.emergencyContactName ?? "",
    d.emergencyContactPhone ?? "",
    registrationStatusLabel(d.registrationStatus),
    d.preferences.map((p) => `${p.rank}. ${p.committeeName}`).join("; "),
    formatDate(d.createdAt),
  ]);

  return (
    <AdminShell activePath="/dashboard/admin/schools">
      <div className="space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Button variant="ghost" size="sm" className="-ml-2 mb-2" asChild>
              <Link href="/dashboard/admin/schools">← All schools</Link>
            </Button>
            <h1 className="font-heading text-3xl tracking-tight">{school.name}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {conferenceLabel(school.conference)}
              {location ? ` · ${location}` : ""}
              {school.maxDelegates != null
                ? ` · Cap ${school.maxDelegates}`
                : ""}
              {` · ${delegates.length} delegate${delegates.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>

        <div className="grid gap-4 rounded-[1.5rem] border border-border/60 bg-card/60 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              School contact
            </p>
            <p className="mt-1 text-sm">{school.contactEmail ?? "—"}</p>
            <p className="text-sm text-muted-foreground">
              {school.contactPhone ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Sponsor / advisor
            </p>
            <p className="mt-1 text-sm">
              {sponsor
                ? `${sponsor.firstName ?? ""} ${sponsor.lastName ?? ""}`.trim() ||
                  sponsor.email
                : "—"}
            </p>
            <p className="text-sm text-muted-foreground">
              {sponsor?.email ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Address
            </p>
            <p className="mt-1 text-sm">
              {[school.address, school.city, school.state, school.zipCode]
                .filter(Boolean)
                .join(", ") || "—"}
            </p>
          </div>
        </div>

        <section className="rounded-[1.5rem] border border-border/60 bg-card/60 p-5">
          <h2 className="font-heading text-xl text-foreground">
            School preferences
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Schools do not rank specific committees. Ranked preferences appear
            in the roster once individual students are added.
          </p>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Experience mix
              </dt>
              <dd className="mt-1 text-sm">
                {experience
                  ? `Beginner ${experience.beginner ?? 0} · Intermediate ${experience.intermediate ?? 0} · Advanced ${experience.advanced ?? 0}`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Language preference
              </dt>
              <dd className="mt-1 text-sm">
                {details.preferredLanguage === "es"
                  ? "Spanish"
                  : details.preferredLanguage === "en"
                    ? "English"
                    : "—"}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Sponsor contacts
              </dt>
              <dd className="mt-1 space-y-1 text-sm">
                {sponsorNames.length > 0
                  ? sponsorNames.map((sponsor) => (
                      <p key={`${sponsor.name}-${sponsor.email}-${sponsor.phone}`}>
                        {formatSponsorContactLine(sponsor)}
                      </p>
                    ))
                  : "None provided"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Online / hybrid committees
              </dt>
              <dd className="mt-1 text-sm">
                {details.openToOnlineCommittees ? "Open" : "Not marked open"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Image & voice policy
              </dt>
              <dd className="mt-1 text-sm">
                {details.mediaPolicyAcknowledged
                  ? "Acknowledged by school"
                  : "Not acknowledged"}
              </dd>
            </div>
            {details.questionsConcerns ? (
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Questions / concerns
                </dt>
                <dd className="mt-1 text-sm">{details.questionsConcerns}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl text-foreground">
                Invoices & payments
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Collected {formatCurrency(paidCents)}
                {openCents > 0
                  ? ` · Outstanding ${formatCurrency(openCents)}`
                  : ""}
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/admin/payments">All payments</Link>
            </Button>
          </div>

          {payments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No invoices yet for this school.
            </p>
          ) : (
            <div className="space-y-3">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-mono text-sm font-medium">
                      {payment.invoiceNumber}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {payment.method === "check" ? "Check" : "Card"} ·{" "}
                      {formatDate(payment.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono font-semibold">
                      {formatCurrency(
                        payment.amountCents,
                        payment.currency.toUpperCase(),
                      )}
                    </p>
                    <PaymentStatusBadge
                      status={payment.status}
                      method={payment.method}
                    />
                    <Button size="sm" variant="outline" asChild>
                      <Link
                        href={`/invoice/${payment.id}?from=/dashboard/admin/schools/${school.id}`}
                      >
                        View invoice
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <AdminSchoolSlotsPanel
          schoolId={school.id}
          initialSlots={slots}
          allocatable={allocatable}
        />

        <SchoolRosterDirectory
          schoolName={school.name}
          columns={COLUMNS}
          rows={rows}
          rowIds={delegates.map((d) => d.id)}
          exportColumns={EXPORT_COLUMNS}
          exportRows={exportRows}
        />
      </div>
    </AdminShell>
  );
}
