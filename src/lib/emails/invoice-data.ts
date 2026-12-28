import {
  conferenceLabel,
  isConference,
  type Conference,
} from "@/lib/conferences";
import { experienceLevelLabel } from "@/lib/committees";
import {
  CHECK_PAYEE,
  CASH_NOT_ACCEPTED,
  CHECK_RECEIVED_NOTE,
} from "@/lib/payment-info";
import { formatInvoiceNumber } from "@/lib/payments/invoice-numbers";
import { FEES, type FeeSchedule } from "@/lib/registration-pricing";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export type InvoiceLineItem = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  amountCents: number;
};

export type InvoiceDetailRow = {
  label: string;
  value: string;
};

export type PaymentInvoiceModel = {
  paymentId: string;
  invoiceSequence: number;
  invoiceNumber: string;
  invoiceDate: string;
  issuedAt: string;
  billToName: string;
  billToEmail: string;
  conferenceName: string;
  lineItems: InvoiceLineItem[];
  subtotalCents: number;
  totalCents: number;
  totalFormatted: string;
  currency: string;
  paymentMethod: "card" | "check";
  paymentStatus: "pending" | "paid";
  paidDate?: string;
  paidAt?: string;
  memoHint: string;
  stripeReceiptUrl?: string;
  showCheckInstructions: boolean;
  registrationDetails: InvoiceDetailRow[];
  payeeName: string;
  payeeStreet: string;
  payeeCityStateZip: string;
  cashNotAccepted: string;
  checkReceivedNote: string;
};

/** @deprecated Prefer formatInvoiceNumber + stored payments.invoice_number */
export function invoiceNumberFromPaymentId(paymentId: string) {
  const token = paymentId.replace(/-/g, "").slice(0, 8).toUpperCase();
  return `SICMUN-${new Date().getFullYear()}-${token}`;
}

export function displayInvoiceNumber(
  invoiceSequence: number | null | undefined,
  paymentIdFallback?: string,
) {
  if (typeof invoiceSequence === "number" && invoiceSequence > 0) {
    return formatInvoiceNumber(invoiceSequence);
  }
  if (paymentIdFallback) {
    return invoiceNumberFromPaymentId(paymentIdFallback);
  }
  return "SICMUN-PENDING";
}

function feesFromMetadata(
  metadata: Record<string, unknown> | null | undefined,
): FeeSchedule {
  const meta = metadata ?? {};
  const independent = Number(meta.independentDelegateCents);
  const schoolDelegate = Number(meta.schoolDelegateCents);
  const faculty = Number(meta.facultyCents);
  const schoolFee = Number(meta.schoolFeeCents);

  if (
    Number.isFinite(schoolDelegate) &&
    schoolDelegate > 0 &&
    Number.isFinite(faculty) &&
    faculty > 0 &&
    Number.isFinite(schoolFee) &&
    schoolFee > 0
  ) {
    return {
      independentDelegateCents:
        Number.isFinite(independent) && independent > 0
          ? independent
          : FEES.independentDelegateCents,
      schoolDelegateCents: schoolDelegate,
      facultyCents: faculty,
      schoolFeeCents: schoolFee,
    };
  }

  return {
    independentDelegateCents: FEES.independentDelegateCents,
    schoolDelegateCents: FEES.schoolDelegateCents,
    facultyCents: FEES.facultyCents,
    schoolFeeCents: FEES.schoolFeeCents,
  };
}

export function buildIndependentLineItems(
  chaperoneCount: number,
  fees: FeeSchedule = FEES,
): InvoiceLineItem[] {
  return [
    {
      description:
        chaperoneCount > 0
          ? "Independent delegate registration (includes 1 chaperone)"
          : "Independent delegate registration",
      quantity: 1,
      unitPriceCents: fees.independentDelegateCents,
      amountCents: fees.independentDelegateCents,
    },
  ];
}

export function buildSchoolLineItems(
  delegateCount: number,
  facultyCount: number,
  includeSchoolFee: boolean,
  fees: FeeSchedule = FEES,
): InvoiceLineItem[] {
  const items: InvoiceLineItem[] = [];

  if (includeSchoolFee) {
    items.push({
      description: "School registration fee (one-time per school)",
      quantity: 1,
      unitPriceCents: fees.schoolFeeCents,
      amountCents: fees.schoolFeeCents,
    });
  }

  if (delegateCount > 0) {
    items.push({
      description: "Delegate registration",
      quantity: delegateCount,
      unitPriceCents: fees.schoolDelegateCents,
      amountCents: delegateCount * fees.schoolDelegateCents,
    });
  }

  if (facultyCount > 0) {
    items.push({
      description: "Additional chaperone attendance",
      quantity: facultyCount,
      unitPriceCents: fees.facultyCents,
      amountCents: facultyCount * fees.facultyCents,
    });
  }

  return items;
}

function conferenceFromMetadata(metadata: Record<string, unknown>): Conference {
  const value = metadata.conference;
  return typeof value === "string" && isConference(value)
    ? value
    : "high_school";
}

export function buildIndependentRegistrationDetails(input: {
  conference: Conference;
  experienceLevel: string | null;
  grade: string | null;
  schoolName: string | null;
  preferences: Array<{ rank: number; committeeName: string }>;
}): InvoiceDetailRow[] {
  const prefs =
    input.preferences.length > 0
      ? input.preferences
          .slice()
          .sort((a, b) => a.rank - b.rank)
          .map((p) => `${p.rank}. ${p.committeeName}`)
          .join(" · ")
      : "None ranked yet";

  return [
    { label: "Conference", value: conferenceLabel(input.conference) },
    {
      label: "Experience level",
      value: experienceLevelLabel(input.experienceLevel),
    },
    { label: "Grade", value: input.grade || "—" },
    { label: "School", value: input.schoolName || "—" },
    { label: "Committee preferences", value: prefs },
  ];
}

export function buildSchoolRegistrationDetails(input: {
  conference: Conference;
  studentCount: number;
  facultyCount: number;
  experienceBreakdown: {
    beginner: number;
    intermediate: number;
    advanced: number;
  };
  studentsLabel?: string;
}): InvoiceDetailRow[] {
  const { beginner, intermediate, advanced } = input.experienceBreakdown;
  return [
    { label: "Conference", value: conferenceLabel(input.conference) },
    {
      label: input.studentsLabel ?? "Students",
      value: `${input.studentCount} delegate${input.studentCount === 1 ? "" : "s"}`,
    },
    {
      label: "Faculty attending",
      value: `${input.facultyCount}`,
    },
    {
      label: "Experience mix",
      value: `Beginner ${beginner} · Intermediate ${intermediate} · Advanced ${advanced}`,
    },
  ];
}

export function buildInvoiceFromPayment(params: {
  paymentId: string;
  invoiceSequence?: number | null;
  amountCents: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
  billToName: string;
  billToEmail: string;
  stripeReceiptUrl?: string;
  registrationDetails?: InvoiceDetailRow[];
  lineItemOverride?: InvoiceLineItem[];
}): PaymentInvoiceModel {
  const meta = params.metadata ?? {};
  const conference = conferenceFromMetadata(meta);
  const conferenceName = conferenceLabel(conference);
  const paymentMethod = meta.paymentMethod === "check" ? "check" : "card";
  const paymentStatus = params.status === "paid" ? "paid" : "pending";
  const fees = feesFromMetadata(meta);

  const isSchool =
    meta.checkoutType === "school" ||
    meta.registrationType === "delegation_school_pay";

  const lineItems =
    params.lineItemOverride ??
    (isSchool
      ? buildSchoolLineItems(
          Array.isArray(meta.unpaidDelegateIds)
            ? meta.unpaidDelegateIds.length
            : Number(meta.studentCount ?? 0),
          Number(meta.sponsorsAttending ?? 0),
          Boolean(meta.includedSchoolFee ?? true),
          fees,
        )
      : buildIndependentLineItems(Number(meta.chaperoneCount ?? 0), fees));

  const subtotalCents = lineItems.reduce((sum, item) => sum + item.amountCents, 0);
  const issuedAt = formatDateTime(params.createdAt);
  const paidAt =
    paymentStatus === "paid" ? formatDateTime(params.updatedAt) : undefined;
  const invoiceSequence =
    typeof params.invoiceSequence === "number" && params.invoiceSequence > 0
      ? params.invoiceSequence
      : 0;

  return {
    paymentId: params.paymentId,
    invoiceSequence,
    invoiceNumber: displayInvoiceNumber(invoiceSequence, params.paymentId),
    invoiceDate: issuedAt,
    issuedAt,
    billToName: params.billToName,
    billToEmail: params.billToEmail,
    conferenceName,
    lineItems,
    subtotalCents,
    totalCents: params.amountCents,
    totalFormatted: formatCurrency(
      params.amountCents,
      params.currency.toUpperCase(),
    ),
    currency: params.currency,
    paymentMethod,
    paymentStatus,
    paidDate: paidAt,
    paidAt,
    memoHint: `Include ${params.billToName} and ${conferenceName} on the check memo line.`,
    stripeReceiptUrl: params.stripeReceiptUrl,
    showCheckInstructions:
      paymentMethod === "check" && paymentStatus === "pending",
    registrationDetails: params.registrationDetails ?? [
      { label: "Conference", value: conferenceName },
    ],
    payeeName: CHECK_PAYEE.name,
    payeeStreet: CHECK_PAYEE.street,
    payeeCityStateZip: CHECK_PAYEE.cityStateZip,
    cashNotAccepted: CASH_NOT_ACCEPTED,
    checkReceivedNote: CHECK_RECEIVED_NOTE,
  };
}
