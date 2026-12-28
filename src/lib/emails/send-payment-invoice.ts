import { PaymentInvoiceEmail } from "@/emails";
import { loadPaymentInvoiceModel } from "@/lib/emails/load-payment-invoice";
import { getW9Attachment } from "@/lib/emails/w9-attachment";
import { EMAIL_FROM, getResend } from "@/lib/resend";

export type PaymentInvoiceVariant = "pending_check" | "paid";

function invoiceSubject(
  invoiceNumber: string,
  variant: PaymentInvoiceVariant,
  paymentMethod: "card" | "check",
) {
  if (variant === "pending_check") {
    return `SICMUN Invoice ${invoiceNumber} — pay by check`;
  }
  if (paymentMethod === "check") {
    return `SICMUN Receipt ${invoiceNumber} — check received`;
  }
  return `SICMUN Receipt ${invoiceNumber} — payment received`;
}

export async function sendPaymentInvoiceEmail(options: {
  paymentId: string;
  variant: PaymentInvoiceVariant;
  stripeReceiptUrl?: string;
}) {
  const invoice = await loadPaymentInvoiceModel(options.paymentId, {
    stripeReceiptUrl: options.stripeReceiptUrl,
  });

  if (!invoice.billToEmail) {
    throw new Error("No recipient email found for invoice");
  }

  // Paid emails are receipts; pending check emails are invoices due.
  const model =
    options.variant === "paid"
      ? { ...invoice, paymentStatus: "paid" as const, showCheckInstructions: false }
      : invoice;

  const resend = getResend();
  await resend.emails.send({
    from: EMAIL_FROM,
    to: invoice.billToEmail,
    subject: invoiceSubject(
      invoice.invoiceNumber,
      options.variant,
      invoice.paymentMethod,
    ),
    html: PaymentInvoiceEmail(model),
    attachments: [getW9Attachment()],
  });
}
