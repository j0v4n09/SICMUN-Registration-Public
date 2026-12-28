"use client";

import Link from "next/link";
import type { PaymentInvoiceModel } from "@/lib/emails/invoice-data";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SicmunLogo } from "@/components/brand/sicmun-logo";

export function InvoiceDocument({
  invoice,
  backHref,
  backLabel = "Back",
}: {
  invoice: PaymentInvoiceModel;
  backHref?: string;
  backLabel?: string;
}) {
  const money = (cents: number) =>
    formatCurrency(cents, invoice.currency.toUpperCase());
  const isPaid = invoice.paymentStatus === "paid";
  const title = isPaid ? "Receipt" : "Invoice";

  return (
    <div className="min-h-[100dvh] bg-background print:bg-white">
      <div className="border-b border-border/60 bg-card/70 print:hidden">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <SicmunLogo href="/" size="sm" />
          <div className="flex items-center gap-2">
            {backHref ? (
              <Button variant="ghost" size="sm" asChild>
                <Link href={backHref}>{backLabel}</Link>
              </Button>
            ) : null}
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              Print / save PDF
            </Button>
          </div>
        </div>
      </div>

      <article className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 print:py-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              Example Organizer LLC · SICMUN
            </p>
            <h1 className="mt-2 font-heading text-3xl text-foreground">
              {title} {invoice.invoiceNumber}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Issued {invoice.issuedAt}
              {isPaid && invoice.paidAt ? ` · Paid ${invoice.paidAt}` : ""}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${
              isPaid
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100"
            }`}
          >
            {isPaid ? "PAID" : "PAYMENT DUE"}
          </span>
        </header>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Bill to
            </p>
            <p className="mt-1 font-medium text-foreground">{invoice.billToName}</p>
            {invoice.billToEmail ? (
              <p className="text-sm text-muted-foreground">{invoice.billToEmail}</p>
            ) : null}
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Conference
            </p>
            <p className="mt-1 font-medium text-foreground">
              {invoice.conferenceName}
            </p>
            <p className="text-sm text-muted-foreground">
              Method: {invoice.paymentMethod === "check" ? "Check" : "Card"}
            </p>
          </div>
        </div>

        {invoice.registrationDetails.length > 0 ? (
          <section className="rounded-2xl border border-border/70 bg-muted/20 p-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Registration details
            </p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              {invoice.registrationDetails.map((row) => (
                <div key={row.label}>
                  <dt className="text-xs text-muted-foreground">{row.label}</dt>
                  <dd className="text-sm text-foreground">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        <div className="overflow-x-auto rounded-2xl border border-border/70">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead className="border-b border-border/70 bg-muted/30 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium text-center">Qty</th>
                <th className="px-4 py-3 font-medium text-right">Unit</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems.map((item) => (
                <tr
                  key={`${item.description}-${item.quantity}`}
                  className="border-b border-border/50"
                >
                  <td className="px-4 py-3 text-foreground">{item.description}</td>
                  <td className="px-4 py-3 text-center text-muted-foreground">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {money(item.unitPriceCents)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-foreground">
                    {money(item.amountCents)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="px-4 py-4 text-right font-medium">
                  Total
                </td>
                <td className="px-4 py-4 text-right font-mono text-lg font-semibold">
                  {invoice.totalFormatted}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {invoice.showCheckInstructions ? (
          <section className="space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
            <p className="font-medium text-foreground">Pay by check</p>
            <p className="text-muted-foreground">
              Make checks payable to and mail to:
            </p>
            <p className="text-foreground">
              {invoice.payeeName}
              <br />
              {invoice.payeeStreet}
              <br />
              {invoice.payeeCityStateZip}
            </p>
            <p className="text-muted-foreground">{invoice.memoHint}</p>
            <p className="font-medium text-amber-800 dark:text-amber-200">
              {invoice.cashNotAccepted}
            </p>
            <p className="text-muted-foreground">{invoice.checkReceivedNote}</p>
          </section>
        ) : null}

        {isPaid ? (
          <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm text-emerald-900 dark:text-emerald-100">
            Payment of {invoice.totalFormatted} received
            {invoice.paidAt ? ` on ${invoice.paidAt}` : ""}. Registration is
            confirmed.
            {invoice.stripeReceiptUrl ? (
              <>
                {" "}
                <a
                  href={invoice.stripeReceiptUrl}
                  className="underline underline-offset-2"
                  target="_blank"
                  rel="noreferrer"
                >
                  Stripe receipt
                </a>
              </>
            ) : null}
          </section>
        ) : null}
      </article>
    </div>
  );
}
