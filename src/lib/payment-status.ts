export type PaymentStatus =
  | "pending"
  | "paid"
  | "refunded"
  | "cancelled"
  | "failed";

export type PaymentMethod = "card" | "check";

export type RegistrationStatus =
  | "draft"
  | "pending_payment"
  | "active"
  | "cancelled";

export type StatusTone =
  | "success"
  | "warning"
  | "destructive"
  | "muted"
  | "outline";

export function paymentMethodFromMetadata(
  metadata: unknown,
  stripeCheckoutSessionId?: string | null,
): PaymentMethod {
  if (
    metadata &&
    typeof metadata === "object" &&
    "paymentMethod" in metadata &&
    (metadata as { paymentMethod?: unknown }).paymentMethod === "check"
  ) {
    return "check";
  }
  if (!stripeCheckoutSessionId) {
    return "check";
  }
  return "card";
}

export function paymentStatusLabel(
  status: string,
  method?: PaymentMethod | null,
): string {
  if (status === "pending" && method === "check") return "Awaiting check";
  if (status === "paid" && method === "check") return "Accepted";
  switch (status) {
    case "pending":
      return "Pending";
    case "paid":
      return "Paid";
    case "refunded":
      return "Refunded";
    case "cancelled":
      return "Cancelled";
    case "failed":
      return "Failed";
    default:
      return status.replace(/_/g, " ");
  }
}

export function paymentStatusTone(status: string): StatusTone {
  switch (status) {
    case "paid":
      return "success";
    case "pending":
      return "warning";
    case "failed":
    case "cancelled":
      return "destructive";
    case "refunded":
      return "muted";
    default:
      return "outline";
  }
}

export function registrationStatusLabel(
  status: string,
  method?: PaymentMethod | null,
): string {
  if (status === "pending_payment" && method === "check") {
    return "Awaiting check";
  }
  switch (status) {
    case "active":
      return "Confirmed";
    case "pending_payment":
      return "Awaiting payment";
    case "draft":
      return "In progress";
    case "cancelled":
      return "Cancelled";
    default:
      return status.replace(/_/g, " ");
  }
}

export function registrationStatusTone(status: string): StatusTone {
  switch (status) {
    case "active":
      return "success";
    case "pending_payment":
      return "warning";
    case "cancelled":
      return "destructive";
    case "draft":
      return "muted";
    default:
      return "outline";
  }
}
