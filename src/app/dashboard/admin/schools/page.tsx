import type { Metadata } from "next";
import { listAdminSchools, listAdminSponsors } from "@/actions/admin";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { AdminDataTable } from "@/features/admin/components/admin-data-table";
import { SchoolDirectory } from "@/features/admin/components/school-directory";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin Schools" };
export const dynamic = "force-dynamic";

export default async function AdminSchoolsPage() {
  const [schoolsResult, sponsorsResult] = await Promise.all([
    listAdminSchools(),
    listAdminSponsors(),
  ]);

  return (
    <AdminShell activePath="/dashboard/admin/schools">
      <div className="space-y-8">
        {schoolsResult.success ? (
          <SchoolDirectory
            columns={[
              "Name",
              "Conference",
              "Contact",
              "Delegates",
              "Max",
              "Created",
            ]}
            rows={schoolsResult.data.map((s) => [
              s.name,
              s.conference === "junior" ? "SICMUN Jr." : "SICMUN HS",
              s.contactEmail ?? "",
              String(s.delegateCount),
              String(s.maxDelegates ?? ""),
              formatDate(s.createdAt),
            ])}
            rowIds={schoolsResult.data.map((s) => s.id)}
            exportColumns={[
              "Name",
              "Conference",
              "Contact email",
              "Contact phone",
              "City",
              "State",
              "Delegates",
              "Max delegates",
              "Created",
            ]}
            exportRows={schoolsResult.data.map((s) => [
              s.name,
              s.conference === "junior" ? "SICMUN Jr." : "SICMUN HS",
              s.contactEmail ?? "",
              s.contactPhone ?? "",
              s.city ?? "",
              s.state ?? "",
              String(s.delegateCount),
              String(s.maxDelegates ?? ""),
              formatDate(s.createdAt),
            ])}
          />
        ) : (
          <p className="text-sm text-destructive">{schoolsResult.error}</p>
        )}

        {sponsorsResult.success ? (
          <AdminDataTable
            title="Sponsors"
            description="Advisor accounts linked to schools."
            exportName="sponsors.csv"
            columns={["Name", "Email", "School", "Conference", "Created"]}
            rows={sponsorsResult.data.map((s) => [
              `${s.firstName ?? ""} ${s.lastName ?? ""}`.trim() || "—",
              s.email,
              s.schoolName,
              s.conference === "junior" ? "SICMUN Jr." : "SICMUN HS",
              formatDate(s.createdAt),
            ])}
          />
        ) : null}
      </div>
    </AdminShell>
  );
}
