import type { Metadata } from "next";
import { listAdminInvites } from "@/actions/admin";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { AdminDataTable } from "@/features/admin/components/admin-data-table";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin Invites" };
export const dynamic = "force-dynamic";

export default async function AdminInvitesPage() {
  const result = await listAdminInvites();

  return (
    <AdminShell activePath="/dashboard/admin/invites">
      {!result.success ? (
        <p className="text-sm text-destructive">{result.error}</p>
      ) : (
        <AdminDataTable
          title="Invitations"
          description="School invite tokens across conferences."
          exportName="invites.csv"
          columns={[
            "School",
            "Conference",
            "Assigned email",
            "Status",
            "Expires",
            "Created",
          ]}
          rows={result.data.map((i) => [
            i.schoolName,
            i.conference === "junior" ? "SICMUN Jr." : "SICMUN HS",
            i.assignedEmail ?? "",
            i.status,
            formatDate(i.expiresAt),
            formatDate(i.createdAt),
          ])}
        />
      )}
    </AdminShell>
  );
}
