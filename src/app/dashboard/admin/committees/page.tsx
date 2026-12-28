import type { Metadata } from "next";
import { listCommittees } from "@/actions/admin";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { CommitteeManager } from "@/features/admin/components/committee-manager";

export const metadata: Metadata = { title: "Admin Committees" };
export const dynamic = "force-dynamic";

export default async function AdminCommitteesPage() {
  const result = await listCommittees();

  return (
    <AdminShell activePath="/dashboard/admin/committees">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Committees</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create, edit, open/close, and capacity-manage rooms for Jr. and HS.
        </p>
      </div>
      {!result.success ? (
        <p className="text-sm text-destructive">{result.error}</p>
      ) : (
        <CommitteeManager committees={result.data} />
      )}
    </AdminShell>
  );
}
