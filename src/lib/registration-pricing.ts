import { formatCurrency } from "@/lib/utils";

export type PricingWindowId = "priority" | "standard" | "late";

export type FeeSchedule = {
  independentDelegateCents: number;
  schoolDelegateCents: number;
  facultyCents: number;
  schoolFeeCents: number;
};

/** Fees by registration window. Rate is locked when payment is made / check is sent. */
export const PRICING_BY_WINDOW: Record<PricingWindowId, FeeSchedule> = {
  priority: {
    independentDelegateCents: 12000,
    schoolDelegateCents: 7500,
    facultyCents: 2500,
    schoolFeeCents: 3000,
  },
  standard: {
    independentDelegateCents: 12500,
    schoolDelegateCents: 8000,
    facultyCents: 2500,
    schoolFeeCents: 3500,
  },
  late: {
    independentDelegateCents: 13500,
    schoolDelegateCents: 8500,
    facultyCents: 3000,
    schoolFeeCents: 4000,
  },
};

/** Shared marketing/registration pricing + windows. */
export const REGISTRATION_WINDOWS = [
  {
    id: "priority" as const,
    label: "Priority registration",
    dates: "September 22 – October 11, 2026",
    startDate: "2026-09-22",
    endDate: "2026-10-11",
    note: "Discounted fees — only if payment is received or check is sent by October 11",
  },
  {
    id: "standard" as const,
    label: "Standard registration",
    dates: "October 12 – December 13, 2026",
    startDate: "2026-10-12",
    endDate: "2026-12-13",
    note: "Standard pricing while seats remain",
  },
  {
    id: "late" as const,
    label: "Late registration",
    dates: "December 14, 2026 – January 11, 2027",
    startDate: "2026-12-14",
    endDate: "2027-01-11",
    note: "Limited seats; assignment flexibility may be reduced",
  },
] as const;

export const REGISTRATION_EARLY_NOTE =
  "We encourage schools to register early, as committee spaces may be limited.";

export const ASSIGNMENTS_RELEASE_NOTE =
  "Committee and country assignments are sent after December 15, and only if registration is paid. Paying earlier does not release assignments sooner.";

/** Calendar date key in America/Chicago (YYYY-MM-DD). */
export function conferenceDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Active pricing window for a payment date.
 * Prices auto-switch when the next window starts (based on when you pay).
 */
export function getPricingWindowId(date = new Date()): PricingWindowId {
  const key = conferenceDateKey(date);
  if (key <= REGISTRATION_WINDOWS[0].endDate) return "priority";
  if (key <= REGISTRATION_WINDOWS[1].endDate) return "standard";
  return "late";
}

export function getFeesForWindow(windowId: PricingWindowId): FeeSchedule {
  return PRICING_BY_WINDOW[windowId];
}

export function getFeesForDate(date = new Date()): FeeSchedule {
  return getFeesForWindow(getPricingWindowId(date));
}

export function getCurrentFees(): FeeSchedule {
  return getFeesForDate(new Date());
}

/**
 * Live fee schedule for the current calendar day.
 * Prefer getCurrentFees() / getFeesForWindow() when selecting a display window.
 */
export const FEES: FeeSchedule = {
  get independentDelegateCents() {
    return getCurrentFees().independentDelegateCents;
  },
  get schoolDelegateCents() {
    return getCurrentFees().schoolDelegateCents;
  },
  get facultyCents() {
    return getCurrentFees().facultyCents;
  },
  get schoolFeeCents() {
    return getCurrentFees().schoolFeeCents;
  },
};

export function priceLabel(cents: number) {
  return formatCurrency(cents);
}

/** Sponsors charged on this invoice (0 when covered by another delegation). */
export function billableSponsorCount(
  sponsorsAttending: number,
  coveredByOtherDelegation = false,
) {
  if (coveredByOtherDelegation) return 0;
  return Math.max(0, sponsorsAttending);
}

/** School fee + per-delegate fees + per-sponsor fees. */
export function schoolDelegationTotalCents(
  delegates: number,
  sponsors: number,
  {
    includeSchoolFee = true,
    sponsorsCoveredByOtherDelegation = false,
    fees = getCurrentFees(),
  }: {
    includeSchoolFee?: boolean;
    sponsorsCoveredByOtherDelegation?: boolean;
    fees?: FeeSchedule;
  } = {},
) {
  const sponsorsToBill = billableSponsorCount(
    sponsors,
    sponsorsCoveredByOtherDelegation,
  );
  return (
    (includeSchoolFee ? fees.schoolFeeCents : 0) +
    Math.max(0, delegates) * fees.schoolDelegateCents +
    sponsorsToBill * fees.facultyCents
  );
}

/**
 * Independent fee is flat for the current (or provided) window and includes one chaperone.
 * `chaperones` is kept for call-site compatibility but does not change the total.
 */
export function independentTotalCents(
  _chaperones = 0,
  fees: FeeSchedule = getCurrentFees(),
) {
  return fees.independentDelegateCents;
}
