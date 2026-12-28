"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  markCheckPaymentReceived,
  type AdminPaymentRow,
} from "@/actions/admin";
import { resendPaymentInvoiceEmail } from "@/actions/invoices";
import { PaymentStatusBadge } from "@/components/payment/payment-status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

type Filter = "all" | "pending_checks" | "accepted" | "card_paid";

function downloadPaymentsCsv(payments: AdminPaymentRow[]) {
  const headers = [
    "Invoice",
    "Payer",
    "School",
    "Method",
    "Status",
    "Amount USD",
    "Created",
    "Updated",
    "Payment ID",
  ];
  const lines = [
    headers.join(","),
    ...payments.map((p) =>
      [
        p.invoiceNumber,
        p.payerName,
        p.schoolName ?? "",
        p.method,
        p.status,
        (p.amountCents / 100).toFixed(2),
        p.createdAt instanceof Date
          ? p.createdAt.toISOString()
          : String(p.createdAt),
        p.updatedAt instanceof Date
          ? p.updatedAt.toISOString()
          : String(p.updatedAt),
        p.id,
      ]
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sicmun-payments-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function PaymentConsole({ payments }: { payments: AdminPaymentRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [message, setMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const pendingChecks = payments.filter((p) => p.canAcceptCheck).length;
  const accepted = payments.filter(
    (p) => p.status === "paid" && p.method === "check",
  ).length;
  const paidCents = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amountCents, 0);
  const openCents = payments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + p.amountCents, 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return payments.filter((payment) => {
      if (filter === "pending_checks" && !payment.canAcceptCheck) return false;
      if (
        filter === "accepted" &&
        !(payment.status === "paid" && payment.method === "check")
      ) {
        return false;
      }
      if (
        filter === "card_paid" &&
        !(payment.status === "paid" && payment.method === "card")
      ) {
        return false;
      }
      if (!q) return true;
      return [
        payment.invoiceNumber,
        payment.payerName,
        payment.schoolName ?? "",
        payment.method,
        payment.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [filter, payments, query]);

  function accept(paymentId: string) {
    setMessage(null);
    setPendingId(paymentId);
    startTransition(async () => {
      const result = await markCheckPaymentReceived(paymentId);
      setPendingId(null);
      setMessage(
        result.success
          ? "Check marked accepted. Receipt emailed and registration confirmed."
          : result.error,
      );
      router.refresh();
    });
  }

  function resend(paymentId: string) {
    setMessage(null);
    setPendingId(paymentId);
    startTransition(async () => {
      const result = await resendPaymentInvoiceEmail(paymentId);
      setPendingId(null);
      setMessage(
        result.success
          ? "Invoice / receipt email resent."
          : result.error,
      );
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sequential invoices, card charges, and mailed checks. When a check
            arrives, mark it accepted — we email a receipt automatically.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => downloadPaymentsCsv(visible)}
        >
          Export CSV
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Open checks", pendingChecks],
          ["Accepted checks", accepted],
          ["Collected", formatCurrency(paidCents)],
          ["Outstanding", formatCurrency(openCents)],
        ].map(([label, value]) => (
          <div key={String(label)} className="panel p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["pending_checks", "Awaiting check"],
              ["accepted", "Accepted checks"],
              ["card_paid", "Card paid"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={filter === value ? "default" : "outline"}
              onClick={() => setFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search invoice, payer, or school"
          className="sm:max-w-xs"
        />
      </div>

      {message ? (
        <div className="rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}

      <div className="space-y-3">
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payments match.</p>
        ) : (
          visible.map((payment) => (
            <div
              key={payment.id}
              className={cn(
                "rounded-[1.5rem] border bg-card px-5 py-4",
                payment.canAcceptCheck
                  ? "border-amber-500/30"
                  : "border-border/60",
              )}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">{payment.payerName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <span className="font-mono text-foreground">
                      {payment.invoiceNumber}
                    </span>
                    {" · "}
                    {payment.method === "check" ? "Check" : "Card"}
                    {payment.schoolName && payment.delegateId
                      ? ` · ${payment.schoolName}`
                      : ""}
                    {" · "}
                    {formatDate(payment.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-lg font-semibold">
                    {formatCurrency(
                      payment.amountCents,
                      payment.currency.toUpperCase(),
                    )}
                  </p>
                  <PaymentStatusBadge
                    status={payment.status}
                    method={payment.method}
                  />
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      href={`/invoice/${payment.id}?from=/dashboard/admin/payments`}
                    >
                      View invoice
                    </Link>
                  </Button>
                  {payment.schoolId ? (
                    <Button size="sm" variant="ghost" asChild>
                      <Link href={`/dashboard/admin/schools/${payment.schoolId}`}>
                        School
                      </Link>
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => resend(payment.id)}
                  >
                    {pendingId === payment.id ? "Sending…" : "Resend email"}
                  </Button>
                  {payment.canAcceptCheck ? (
                    <Button
                      size="sm"
                      disabled={isPending}
                      onClick={() => accept(payment.id)}
                    >
                      {pendingId === payment.id
                        ? "Marking…"
                        : "Mark check received"}
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
