"use client";

import { useRouter } from "next/navigation";
import { AdminDataTable } from "@/features/admin/components/admin-data-table";

export function SchoolDirectory({
  columns,
  rows,
  rowIds,
  exportColumns,
  exportRows,
}: {
  columns: string[];
  rows: string[][];
  rowIds: string[];
  exportColumns?: string[];
  exportRows?: string[][];
}) {
  const router = useRouter();

  return (
    <AdminDataTable
      title="Schools"
      description="Select a school to review its full roster and open any delegate’s details."
      exportName="schools.csv"
      columns={columns}
      rows={rows}
      rowIds={rowIds}
      onRowSelect={(id) => router.push(`/dashboard/admin/schools/${id}`)}
      exportColumns={exportColumns}
      exportRows={exportRows}
    />
  );
}
