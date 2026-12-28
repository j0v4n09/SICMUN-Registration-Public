import type { Metadata } from "next";
import { listAdminPayments } from "@/actions/admin";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { PaymentConsole } from "@/features/admin/components/payment-console";

export const metadata: Metadata = { title: "Admin Payments" };
export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const result = await listAdminPayments();

  return (
    <AdminShell activePath="/dashboard/admin/payments">
      {!result.success ? (
        <p className="text-sm text-destructive">{result.error}</p>
      ) : (
        <PaymentConsole payments={result.data} />
      )}
    </AdminShell>
  );
}
