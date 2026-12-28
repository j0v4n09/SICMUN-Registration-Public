import type { Metadata } from "next";
import { getCheckInStats } from "@/actions/check-in";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { CheckInConsole } from "@/features/admin/components/check-in-console";

export const metadata: Metadata = { title: "Check-in" };
export const dynamic = "force-dynamic";

export default async function AdminCheckInPage() {
  const statsResult = await getCheckInStats();
  const stats = statsResult.success
    ? statsResult.data
    : { totalActive: 0, checkedIn: 0, remaining: 0 };

  return (
    <AdminShell activePath="/dashboard/admin/check-in">
      {!statsResult.success ? (
        <p className="mb-4 text-sm text-destructive">{statsResult.error}</p>
      ) : null}
      <CheckInConsole initialStats={stats} />
    </AdminShell>
  );
}
