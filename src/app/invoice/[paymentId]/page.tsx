import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPaymentInvoice } from "@/actions/invoices";
import { InvoiceDocument } from "@/components/payment/invoice-document";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";

export default async function InvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ paymentId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { user } = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { paymentId } = await params;
  const { from } = await searchParams;
  const result = await getPaymentInvoice(paymentId);

  if (!result.success) {
    notFound();
  }

  const backHref =
    from && from.startsWith("/") && !from.startsWith("//")
      ? from
      : "/dashboard";

  return (
    <InvoiceDocument
      invoice={result.data}
      backHref={backHref}
      backLabel="Back"
    />
  );
}
