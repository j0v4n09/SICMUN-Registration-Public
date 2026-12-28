"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAdditionalDelegatesCheckout } from "@/actions/payments";
import { CheckPaymentInstructions } from "@/components/payment/check-payment-instructions";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FEES, priceLabel } from "@/lib/registration-pricing";

export function AddDelegatesPanel({
  schoolId,
  conferenceLabel,
}: {
  schoolId: string;
  conferenceLabel: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [additionalDelegates, setAdditionalDelegates] = useState(1);
  const [beginner, setBeginner] = useState(0);
  const [intermediate, setIntermediate] = useState(0);
  const [advanced, setAdvanced] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "check">("card");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const experienceTotal = beginner + intermediate + advanced;
  const mismatch = experienceTotal !== additionalDelegates;
  const totalCents = Math.max(0, additionalDelegates) * FEES.schoolDelegateCents;

  function setCount(raw: string) {
    const value = Number(raw);
    setAdditionalDelegates(Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1);
  }

  function setExperience(
    setter: (value: number) => void,
    raw: string,
  ) {
    const value = Number(raw);
    setter(Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);
  }

  function submit() {
    setMessage(null);
    if (mismatch) {
      setMessage(t("sponsor.addDelegatesExperience"));
      return;
    }
    startTransition(async () => {
      const result = await createAdditionalDelegatesCheckout({
        schoolId,
        additionalDelegates,
        experienceBeginner: beginner,
        experienceIntermediate: intermediate,
        experienceAdvanced: advanced,
        paymentMethod,
      });
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      if (result.method === "card") {
        window.location.href = result.url;
        return;
      }
      setMessage(t("sponsor.addDelegatesCheckSent"));
      router.refresh();
    });
  }

  return (
    <div className="panel mt-8 space-y-5 p-6">
      <div>
        <p className="font-heading text-lg text-foreground">
          {t("sponsor.addDelegatesTitle")}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("sponsor.addDelegatesBody")}
        </p>
      </div>

      <div className="rounded-2xl border border-border/70 bg-muted/10 px-4 py-3">
        <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          {t("sponsor.addDelegatesConference")}
        </p>
        <p className="mt-1 text-sm font-medium text-foreground">{conferenceLabel}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="additional-delegates">
            {t("sponsor.addDelegatesCount")}
          </Label>
          <Input
            id="additional-delegates"
            type="number"
            min={1}
            value={additionalDelegates}
            onChange={(event) => setCount(event.target.value)}
          />
        </div>
        <div className="flex items-end">
          <p className="text-sm text-muted-foreground">
            {t("sponsor.addDelegatesPrice", {
              price: priceLabel(FEES.schoolDelegateCents),
              total: priceLabel(totalCents),
            })}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["beginner", t("exp.beginner"), beginner, setBeginner],
            ["intermediate", t("exp.intermediate"), intermediate, setIntermediate],
            ["advanced", t("exp.advanced"), advanced, setAdvanced],
          ] as const
        ).map(([key, label, value, setter]) => (
          <div key={key} className="space-y-2">
            <Label htmlFor={`add-${key}`}>{label}</Label>
            <Input
              id={`add-${key}`}
              type="number"
              min={0}
              value={value}
              onChange={(event) => setExperience(setter, event.target.value)}
            />
          </div>
        ))}
      </div>
      {mismatch ? (
        <p className="text-sm text-destructive">
          {t("sponsor.addDelegatesExperience")}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["card", t("sponsor.addDelegatesCard"), t("sponsor.addDelegatesCardHint")],
            ["check", t("sponsor.addDelegatesCheck"), t("sponsor.addDelegatesCheckHint")],
          ] as const
        ).map(([value, label, hint]) => (
          <button
            key={value}
            type="button"
            onClick={() => setPaymentMethod(value)}
            aria-pressed={paymentMethod === value}
            className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
              paymentMethod === value
                ? "border-primary bg-primary/5"
                : "border-border/70 hover:border-primary/35"
            }`}
          >
            <span className="block text-sm font-medium text-foreground">{label}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
          </button>
        ))}
      </div>

      {paymentMethod === "check" ? <CheckPaymentInstructions /> : null}

      {message ? (
        <p className="text-sm text-muted-foreground">{message}</p>
      ) : null}

      <Button onClick={submit} disabled={isPending || mismatch}>
        {paymentMethod === "card"
          ? t("sponsor.addDelegatesPay", { total: priceLabel(totalCents) })
          : t("sponsor.addDelegatesInvoice", { total: priceLabel(totalCents) })}
      </Button>
    </div>
  );
}
