import type { Metadata } from "next";
import { getAssignmentBoard } from "@/actions/assignments";
import { AdminShell } from "@/features/admin/components/admin-shell";
import {
  AssignmentBoard,
  AssignmentConferenceSwitcher,
} from "@/features/admin/components/assignment-board";
import { isConference, type Conference } from "@/lib/conferences";

export const metadata: Metadata = { title: "Admin Assignments" };
export const dynamic = "force-dynamic";

export default async function AdminAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ conference?: string }>;
}) {
  const params = await searchParams;
  const conference: Conference =
    params.conference && isConference(params.conference)
      ? params.conference
      : "high_school";

  const boardResult = await getAssignmentBoard(conference);

  return (
    <AdminShell activePath="/dashboard/admin/assignments">
      <AssignmentConferenceSwitcher conference={conference} />
      {!boardResult.success ? (
        <p className="text-sm text-destructive">{boardResult.error}</p>
      ) : (
        <AssignmentBoard initialBoard={boardResult.data} />
      )}
    </AdminShell>
  );
}
