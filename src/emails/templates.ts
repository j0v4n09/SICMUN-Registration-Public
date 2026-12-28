interface EmailLayoutProps {
  preview: string;
  heading: string;
  children: string;
}

export function emailLayout({ preview, heading, children }: EmailLayoutProps): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <span style="display:none;max-height:0;overflow:hidden;">${preview}</span>
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F8FAFC;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;">
          <tr>
            <td style="background-color:#0F172A;padding:32px;text-align:center;">
              <h1 style="margin:0;color:#FFFFFF;font-size:24px;font-weight:700;">SICMUN</h1>
              <p style="margin:8px 0 0;color:#94A3B8;font-size:14px;">Student International Conference Model United Nations</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 16px;color:#0F172A;font-size:20px;font-weight:600;">${heading}</h2>
              ${children}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;">
              <p style="margin:0;color:#64748B;font-size:12px;text-align:center;">
                © ${new Date().getFullYear()} SICMUN. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function VerifyEmailEmail({ verifyUrl }: { verifyUrl: string }): string {
  return emailLayout({
    preview: "Verify your SICMUN account email address",
    heading: "Verify your email",
    children: `
      <p style="margin:0 0 24px;color:#64748B;font-size:16px;line-height:1.6;">
        Welcome to SICMUN! Please verify your email address to complete your account setup.
      </p>
      <a href="${verifyUrl}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;padding:12px 24px;border-radius:12px;text-decoration:none;font-weight:600;font-size:16px;">
        Verify Email
      </a>
      <p style="margin:24px 0 0;color:#64748B;font-size:14px;line-height:1.6;">
        If you did not create an account, you can safely ignore this email.
      </p>
    `,
  });
}

export function PasswordResetEmail({ resetUrl }: { resetUrl: string }): string {
  return emailLayout({
    preview: "Reset your SICMUN password",
    heading: "Reset your password",
    children: `
      <p style="margin:0 0 24px;color:#64748B;font-size:16px;line-height:1.6;">
        We received a request to reset your SICMUN account password.
      </p>
      <a href="${resetUrl}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;padding:12px 24px;border-radius:12px;text-decoration:none;font-weight:600;font-size:16px;">
        Reset Password
      </a>
      <p style="margin:24px 0 0;color:#64748B;font-size:14px;line-height:1.6;">
        If you did not request this, you can safely ignore this email.
      </p>
    `,
  });
}

export function MagicLinkEmail({ magicUrl }: { magicUrl: string }): string {
  return emailLayout({
    preview: "Your SICMUN sign-in link",
    heading: "Sign in to SICMUN",
    children: `
      <p style="margin:0 0 24px;color:#64748B;font-size:16px;line-height:1.6;">
        Use the button below to sign in to your SICMUN account.
      </p>
      <a href="${magicUrl}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;padding:12px 24px;border-radius:12px;text-decoration:none;font-weight:600;font-size:16px;">
        Sign in
      </a>
    `,
  });
}

export function AdminAlertEmail({
  heading,
  bodyHtml,
}: {
  heading: string;
  bodyHtml: string;
}): string {
  return emailLayout({
    preview: heading,
    heading,
    children: bodyHtml,
  });
}

export function InvitationEmail({
  schoolName,
  inviteUrl,
  expiresAt,
}: {
  schoolName: string;
  inviteUrl: string;
  expiresAt: string;
}): string {
  return emailLayout({
    preview: `You're invited to join ${schoolName} at SICMUN`,
    heading: "You're invited!",
    children: `
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        You've been invited to register as a delegate for <strong style="color:#0F172A;">${schoolName}</strong> at SICMUN.
      </p>
      <p style="margin:0 0 24px;color:#64748B;font-size:16px;line-height:1.6;">
        This invitation link expires on ${expiresAt} and can only be used once.
      </p>
      <a href="${inviteUrl}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;padding:12px 24px;border-radius:12px;text-decoration:none;font-weight:600;font-size:16px;">
        Accept Invitation
      </a>
    `,
  });
}

export function RegistrationConfirmationEmail({
  delegateName,
  conferenceName,
}: {
  delegateName: string;
  conferenceName: string;
}): string {
  return emailLayout({
    preview: "Your SICMUN registration is confirmed",
    heading: "Registration Confirmed",
    children: `
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        Hi ${delegateName},
      </p>
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        Your registration for <strong style="color:#0F172A;">${conferenceName}</strong> has been confirmed. We look forward to seeing you at the conference!
      </p>
      <p style="margin:0;color:#64748B;font-size:16px;line-height:1.6;">
        You can view your registration details anytime from your delegate dashboard.
      </p>
    `,
  });
}

export function SchoolRegistrationConfirmationEmail({
  schoolName,
  conferenceName,
  advisorName,
  delegateCount,
  sponsorCount,
  estimatedTotal,
  paymentMethod,
  dashboardUrl,
}: {
  schoolName: string;
  conferenceName: string;
  advisorName?: string;
  delegateCount: number;
  sponsorCount: number;
  estimatedTotal: string;
  paymentMethod: string;
  dashboardUrl: string;
}): string {
  const greeting = advisorName ? `Hi ${advisorName},` : "Hello,";
  return emailLayout({
    preview: `We received your school registration for ${schoolName}`,
    heading: "School registration received",
    children: `
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        ${greeting}
      </p>
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        We received your school registration for
        <strong style="color:#0F172A;">${schoolName}</strong>
        (${conferenceName}). Thank you for registering with SICMUN IX.
      </p>
      <p style="margin:0 0 8px;color:#0F172A;font-size:14px;font-weight:600;">
        What you submitted
      </p>
      <ul style="margin:0 0 16px;padding-left:20px;color:#64748B;font-size:15px;line-height:1.7;">
        <li>${delegateCount} delegate seat${delegateCount === 1 ? "" : "s"}</li>
        <li>${sponsorCount} sponsor${sponsorCount === 1 ? "" : "s"}</li>
        <li>Estimated total: <strong style="color:#0F172A;">${estimatedTotal}</strong></li>
        <li>Preferred payment: ${paymentMethod === "check" ? "Check" : "Card"}</li>
      </ul>
      <p style="margin:0 0 8px;color:#0F172A;font-size:14px;font-weight:600;">
        Next steps
      </p>
      <ol style="margin:0 0 16px;padding-left:20px;color:#64748B;font-size:15px;line-height:1.7;">
        ${
          paymentMethod === "check"
            ? `<li>Mail your check using the invoice email you will also receive (or already received) with mailing instructions and the W-9.</li>
        <li>You will get another email once SICMUN marks your check as received.</li>`
            : `<li>Complete payment from your sponsor dashboard (card or check).</li>`
        }
        <li>You do not need to enter student names now — SICMUN will reach out with a spreadsheet for delegate details later.</li>
        <li>Committee and country assignments are sent after December 15, and only if registration is paid. Paying earlier does not release assignments sooner.</li>
      </ol>
      <a href="${dashboardUrl}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;padding:12px 24px;border-radius:12px;text-decoration:none;font-weight:600;font-size:16px;">
        Open sponsor dashboard
      </a>
      <p style="margin:24px 0 0;color:#64748B;font-size:14px;line-height:1.6;">
        Questions? Reply to this email or contact
        <a href="mailto:registration@example.com" style="color:#2563EB;">registration@example.com</a>.
      </p>
    `,
  });
}

export function PaymentReceiptEmail({
  delegateName,
  amount,
  receiptUrl,
}: {
  delegateName: string;
  amount: string;
  receiptUrl?: string;
}): string {
  return emailLayout({
    preview: "Your SICMUN payment receipt",
    heading: "Payment Receipt",
    children: `
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        Hi ${delegateName},
      </p>
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        We've received your payment of <strong style="color:#0F172A;">${amount}</strong>. Thank you!
      </p>
      ${
        receiptUrl
          ? `<a href="${receiptUrl}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;padding:12px 24px;border-radius:12px;text-decoration:none;font-weight:600;font-size:16px;">View Receipt</a>`
          : ""
      }
    `,
  });
}

function invoiceStatusBadge(status: "pending" | "paid") {
  if (status === "paid") {
    return `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#DCFCE7;color:#166534;font-size:12px;font-weight:700;letter-spacing:0.04em;">PAID</span>`;
  }
  return `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#FEF3C7;color:#92400E;font-size:12px;font-weight:700;letter-spacing:0.04em;">PAYMENT DUE</span>`;
}

function invoiceLineRows(
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPriceCents: number;
    amountCents: number;
  }>,
  currency: string,
) {
  const money = (cents: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(cents / 100);

  return lineItems
    .map(
      (item) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #E2E8F0;color:#0F172A;font-size:14px;line-height:1.5;">${item.description}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #E2E8F0;color:#64748B;font-size:14px;text-align:center;">${item.quantity}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #E2E8F0;color:#64748B;font-size:14px;text-align:right;">${money(item.unitPriceCents)}</td>
        <td style="padding:12px 0;border-bottom:1px solid #E2E8F0;color:#0F172A;font-size:14px;text-align:right;font-weight:600;">${money(item.amountCents)}</td>
      </tr>`,
    )
    .join("");
}

export function PaymentInvoiceEmail(invoice: {
  invoiceNumber: string;
  invoiceDate: string;
  issuedAt?: string;
  billToName: string;
  billToEmail: string;
  conferenceName: string;
  lineItems: Array<{
    description: string;
    quantity: number;
    unitPriceCents: number;
    amountCents: number;
  }>;
  totalFormatted: string;
  currency: string;
  paymentMethod: "card" | "check";
  paymentStatus: "pending" | "paid";
  paidDate?: string;
  paidAt?: string;
  memoHint: string;
  stripeReceiptUrl?: string;
  showCheckInstructions: boolean;
  registrationDetails?: Array<{ label: string; value: string }>;
  payeeName: string;
  payeeStreet: string;
  payeeCityStateZip: string;
  cashNotAccepted: string;
  checkReceivedNote: string;
}): string {
  const paymentMethodLabel =
    invoice.paymentMethod === "check" ? "Check" : "Card (Stripe)";
  const preview =
    invoice.paymentStatus === "paid"
      ? `SICMUN receipt ${invoice.invoiceNumber} — payment received`
      : `SICMUN invoice ${invoice.invoiceNumber} — payment due`;
  const issuedAt = invoice.issuedAt ?? invoice.invoiceDate;
  const paidAt = invoice.paidAt ?? invoice.paidDate;
  const documentLabel =
    invoice.paymentStatus === "paid" ? "Receipt" : "Invoice";
  const documentNumberLabel =
    invoice.paymentStatus === "paid" ? "Receipt / Invoice #" : "Invoice #";

  const registrationSection =
    invoice.registrationDetails && invoice.registrationDetails.length > 0
      ? `
      <div style="margin:0 0 24px;padding:16px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
        <p style="margin:0 0 12px;color:#0F172A;font-size:14px;font-weight:700;letter-spacing:0.04em;">REGISTRATION DETAILS</p>
        ${invoice.registrationDetails
          .map(
            (row) => `
          <p style="margin:0 0 8px;color:#64748B;font-size:13px;line-height:1.55;">
            <strong style="color:#0F172A;">${row.label}:</strong> ${row.value}
          </p>`,
          )
          .join("")}
      </div>`
      : "";

  const paidSection =
    invoice.paymentStatus === "paid"
      ? `
      <div style="margin:24px 0 0;padding:16px;border-radius:12px;background:#ECFDF5;border:1px solid #BBF7D0;">
        <p style="margin:0 0 8px;color:#166534;font-size:15px;font-weight:700;">Payment received</p>
        <p style="margin:0;color:#166534;font-size:14px;line-height:1.6;">
          Thank you. Your payment of <strong>${invoice.totalFormatted}</strong> was received${
            paidAt ? ` on ${paidAt}` : ""
          }. Your SICMUN registration is confirmed.
        </p>
        ${
          invoice.stripeReceiptUrl
            ? `<p style="margin:12px 0 0;"><a href="${invoice.stripeReceiptUrl}" style="color:#086DB9;font-weight:600;text-decoration:none;">View Stripe receipt</a></p>`
            : ""
        }
      </div>`
      : "";

  const checkSection = invoice.showCheckInstructions
    ? `
      <div style="margin:24px 0 0;padding:16px;border-radius:12px;background:#F8FAFC;border:1px solid #E2E8F0;">
        <p style="margin:0 0 8px;color:#0F172A;font-size:15px;font-weight:700;">Pay by check</p>
        <p style="margin:0 0 12px;color:#64748B;font-size:14px;line-height:1.6;">
          Make checks payable to and mail to:
        </p>
        <p style="margin:0;color:#0F172A;font-size:14px;line-height:1.7;">
          ${invoice.payeeName}<br />
          ${invoice.payeeStreet}<br />
          ${invoice.payeeCityStateZip}
        </p>
        <p style="margin:12px 0 0;color:#64748B;font-size:14px;line-height:1.6;">${invoice.memoHint}</p>
        <p style="margin:12px 0 0;padding:10px 12px;border-radius:10px;background:#FEF3C7;color:#92400E;font-size:13px;line-height:1.5;">${invoice.cashNotAccepted}</p>
        <p style="margin:12px 0 0;color:#64748B;font-size:13px;line-height:1.6;">${invoice.checkReceivedNote}</p>
      </div>`
    : "";

  return emailLayout({
    preview,
    heading: documentLabel,
    children: `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        <tr>
          <td style="vertical-align:top;">
            <p style="margin:0;color:#64748B;font-size:12px;font-weight:700;letter-spacing:0.08em;">FROM</p>
            <p style="margin:6px 0 0;color:#0F172A;font-size:15px;font-weight:600;">Example Organizer LLC</p>
            <p style="margin:4px 0 0;color:#64748B;font-size:13px;line-height:1.6;">
              SICMUN Registration · ${invoice.conferenceName}
            </p>
          </td>
          <td style="vertical-align:top;text-align:right;">
            ${invoiceStatusBadge(invoice.paymentStatus)}
          </td>
        </tr>
      </table>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
        <tr>
          <td style="width:50%;vertical-align:top;padding-right:12px;">
            <p style="margin:0;color:#64748B;font-size:12px;font-weight:700;letter-spacing:0.08em;">BILL TO</p>
            <p style="margin:6px 0 0;color:#0F172A;font-size:15px;font-weight:600;">${invoice.billToName}</p>
            <p style="margin:4px 0 0;color:#64748B;font-size:13px;">${invoice.billToEmail}</p>
          </td>
          <td style="width:50%;vertical-align:top;padding-left:12px;">
            <p style="margin:0 0 8px;color:#64748B;font-size:13px;"><strong style="color:#0F172A;">${documentNumberLabel}:</strong> ${invoice.invoiceNumber}</p>
            <p style="margin:0 0 8px;color:#64748B;font-size:13px;"><strong style="color:#0F172A;">Issued:</strong> ${issuedAt}</p>
            <p style="margin:0 0 8px;color:#64748B;font-size:13px;"><strong style="color:#0F172A;">Payment method:</strong> ${paymentMethodLabel}</p>
            ${
              paidAt
                ? `<p style="margin:0;color:#64748B;font-size:13px;"><strong style="color:#0F172A;">Paid on:</strong> ${paidAt}</p>`
                : ""
            }
          </td>
        </tr>
      </table>

      ${registrationSection}

      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        <thead>
          <tr>
            <th align="left" style="padding:0 0 10px;border-bottom:2px solid #CBD5E1;color:#64748B;font-size:12px;font-weight:700;letter-spacing:0.06em;">DESCRIPTION</th>
            <th align="center" style="padding:0 8px 10px;border-bottom:2px solid #CBD5E1;color:#64748B;font-size:12px;font-weight:700;letter-spacing:0.06em;">QTY</th>
            <th align="right" style="padding:0 8px 10px;border-bottom:2px solid #CBD5E1;color:#64748B;font-size:12px;font-weight:700;letter-spacing:0.06em;">UNIT</th>
            <th align="right" style="padding:0 0 10px;border-bottom:2px solid #CBD5E1;color:#64748B;font-size:12px;font-weight:700;letter-spacing:0.06em;">AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          ${invoiceLineRows(invoice.lineItems, invoice.currency)}
        </tbody>
      </table>

      <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
        <tr>
          <td></td>
          <td style="width:220px;padding-top:8px;border-top:2px solid #0F172A;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="padding:8px 0;color:#64748B;font-size:14px;">Total due</td>
                <td style="padding:8px 0;color:#0F172A;font-size:18px;font-weight:700;text-align:right;">${invoice.totalFormatted}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      ${paidSection}
      ${checkSection}

      <p style="margin:24px 0 0;color:#64748B;font-size:13px;line-height:1.6;">
        The Example Organizer LLC W-9 form is attached to this email for your records.
        Questions? Contact <a href="mailto:registration@example.com" style="color:#086DB9;text-decoration:none;">Registration Team &lt;registration@example.com&gt;</a>.
      </p>
    `,
  });
}

export function CommitteeAssignmentEmail({
  delegateName,
  committeeName,
  countryName,
  chairName,
}: {
  delegateName: string;
  committeeName: string;
  countryName?: string;
  chairName?: string;
}): string {
  return emailLayout({
    preview: countryName
      ? `You're representing ${countryName} in ${committeeName}`
      : `You've been assigned to ${committeeName}`,
    heading: "Committee Assignment",
    children: `
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        Hi ${delegateName},
      </p>
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        You've been assigned to <strong style="color:#0F172A;">${committeeName}</strong>.
      </p>
      ${
        countryName
          ? `<p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">You will represent <strong style="color:#0F172A;">${countryName}</strong>.</p>`
          : ""
      }
      ${
        chairName
          ? `<p style="margin:0;color:#64748B;font-size:16px;line-height:1.6;">Committee Chair: ${chairName}</p>`
          : ""
      }
    `,
  });
}

export function ReminderEmail({
  delegateName,
  message,
  actionUrl,
  actionLabel,
}: {
  delegateName: string;
  message: string;
  actionUrl: string;
  actionLabel: string;
}): string {
  return emailLayout({
    preview: message,
    heading: "Registration Reminder",
    children: `
      <p style="margin:0 0 16px;color:#64748B;font-size:16px;line-height:1.6;">
        Hi ${delegateName},
      </p>
      <p style="margin:0 0 24px;color:#64748B;font-size:16px;line-height:1.6;">
        ${message}
      </p>
      <a href="${actionUrl}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;padding:12px 24px;border-radius:12px;text-decoration:none;font-weight:600;font-size:16px;">
        ${actionLabel}
      </a>
    `,
  });
}
