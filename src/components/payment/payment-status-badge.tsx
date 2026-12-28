import { Badge } from "@/components/ui/badge";
import {
  paymentStatusLabel,
  paymentStatusTone,
  registrationStatusLabel,
  registrationStatusTone,
  type PaymentMethod,
} from "@/lib/payment-status";
import { cn } from "@/lib/utils";

const toneDot: Record<string, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  destructive: "bg-destructive",
  muted: "bg-muted-foreground/50",
  outline: "bg-muted-foreground/40",
};

export function PaymentStatusBadge({
  status,
  method,
  className,
}: {
  status: string;
  method?: PaymentMethod | null;
  className?: string;
}) {
  const tone = paymentStatusTone(status);
  return (
    <Badge variant={tone} className={cn("gap-1.5 capitalize", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", toneDot[tone])} />
      {paymentStatusLabel(status, method)}
    </Badge>
  );
}

export function RegistrationStatusBadge({
  status,
  method,
  className,
}: {
  status: string;
  method?: PaymentMethod | null;
  className?: string;
}) {
  const tone = registrationStatusTone(status);
  return (
    <Badge variant={tone} className={cn("gap-1.5", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", toneDot[tone])} />
      {registrationStatusLabel(status, method)}
    </Badge>
  );
}
