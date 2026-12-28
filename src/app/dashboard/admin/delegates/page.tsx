import type { Metadata } from "next";
import { listAdminDelegates } from "@/actions/admin";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { DelegateDirectory } from "@/features/admin/components/delegate-directory";
import { registrationStatusLabel } from "@/lib/payment-status";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin Delegates" };
export const dynamic = "force-dynamic";

const COLUMNS = [
  "Name",
  "Email",
  "Conf",
  "Grade",
  "School",
  "Path",
  "Status",
  "Checked in",
  "Created",
];

const EXPORT_COLUMNS = [
  "Name",
  "Preferred name",
  "Email",
  "Phone",
  "Conference",
  "Grade",
  "Country",
  "School",
  "Path",
  "Status",
  "Experience",
  "Dietary restrictions",
  "Accessibility needs",
  "Emergency contact",
  "Emergency phone",
  "Guardian name",
  "Guardian phone",
  "Guardian email",
  "Policies accepted",
  "Checked in",
  "Created",
];

export default async function AdminDelegatesPage() {
  const result = await listAdminDelegates();

  if (!result.success) {
    return (
      <AdminShell activePath="/dashboard/admin/delegates">
        <p className="text-sm text-destructive">{result.error}</p>
      </AdminShell>
    );
  }

  const delegates = result.data;
  const conf = (value: string) => (value === "junior" ? "Jr." : "HS");
  const path = (value: string) =>
    value === "independent" ? "Independent" : "Delegation";

  const rows = delegates.map((d) => [
    `${d.firstName} ${d.lastName}`,
    d.email,
    conf(d.conference),
    d.grade ?? "",
    d.schoolName ?? "",
    path(d.registrationType),
    registrationStatusLabel(d.registrationStatus),
    d.checkedInAt ? "Yes" : "No",
    formatDate(d.createdAt),
  ]);

  const exportRows = delegates.map((d) => [
    `${d.firstName} ${d.lastName}`,
    d.preferredName ?? "",
    d.email,
    d.phone ?? "",
    conf(d.conference),
    d.grade ?? "",
    d.country ?? "",
    d.schoolName ?? "",
    path(d.registrationType),
    registrationStatusLabel(d.registrationStatus),
    d.experienceLevel ?? "",
    d.dietaryRestrictions ?? "",
    d.accessibilityNeeds ?? "",
    d.emergencyContactName ?? "",
    d.emergencyContactPhone ?? "",
    d.guardianName ?? "",
    d.guardianPhone ?? "",
    d.guardianEmail ?? "",
    d.policiesAcceptedAt ? formatDate(d.policiesAcceptedAt) : "",
    d.checkedInAt ? formatDate(d.checkedInAt) : "",
    formatDate(d.createdAt),
  ]);

  return (
    <AdminShell activePath="/dashboard/admin/delegates">
      <DelegateDirectory
        columns={COLUMNS}
        rows={rows}
        rowIds={delegates.map((d) => d.id)}
        exportColumns={EXPORT_COLUMNS}
        exportRows={exportRows}
      />
    </AdminShell>
  );
}
