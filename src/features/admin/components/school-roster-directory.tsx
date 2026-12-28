"use client";

import { useCallback, useState, useTransition } from "react";
import {
  getAdminDelegateDetail,
  type AdminDelegateDetail,
} from "@/actions/admin";
import { AdminDataTable } from "@/features/admin/components/admin-data-table";
import { DelegateDetailDrawer } from "@/features/admin/components/delegate-detail-drawer";

export function SchoolRosterDirectory({
  schoolName,
  columns,
  rows,
  rowIds,
  exportColumns,
  exportRows,
}: {
  schoolName: string;
  columns: string[];
  rows: string[][];
  rowIds: string[];
  exportColumns: string[];
  exportRows: string[][];
}) {
  const [detail, setDetail] = useState<AdminDelegateDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const openDelegate = useCallback((id: string) => {
    setIsOpen(true);
    setDetail(null);
    setError(null);
    startTransition(async () => {
      const result = await getAdminDelegateDetail(id);
      if (result.success) setDetail(result.data);
      else setError(result.error);
    });
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setDetail(null);
    setError(null);
  }, []);

  return (
    <>
      <AdminDataTable
        title={`${schoolName} roster`}
        description="Select a delegate to see every submitted detail, committee preferences, and payments."
        exportName={`${schoolName.replace(/\s+/g, "-").toLowerCase()}-roster.csv`}
        columns={columns}
        rows={rows}
        rowIds={rowIds}
        onRowSelect={openDelegate}
        exportColumns={exportColumns}
        exportRows={exportRows}
      />
      {isOpen ? (
        <DelegateDetailDrawer
          detail={detail}
          isLoading={isPending}
          error={error}
          onClose={close}
        />
      ) : null}
    </>
  );
}
