"use client";

import { useLanguage } from "@/components/providers/language-provider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SponsorContact } from "@/lib/sponsor-contacts";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function SponsorContactFields({
  index,
  idPrefix,
  value,
  onChange,
  errors,
}: {
  index: number;
  idPrefix: string;
  value: SponsorContact;
  onChange: (next: SponsorContact) => void;
  errors?: { name?: string; email?: string; phone?: string };
}) {
  const { t } = useLanguage();
  const number = index + 1;

  return (
    <div className="grid gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4 sm:grid-cols-3">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-name-${index}`}>
          {t("schoolForm.sponsorName", { n: number })}
        </Label>
        <Input
          id={`${idPrefix}-name-${index}`}
          value={value.name}
          onChange={(event) => onChange({ ...value, name: event.target.value })}
        />
        <FieldError message={errors?.name} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-email-${index}`}>
          {t("schoolForm.sponsorEmail", { n: number })}
        </Label>
        <Input
          id={`${idPrefix}-email-${index}`}
          type="email"
          value={value.email}
          onChange={(event) => onChange({ ...value, email: event.target.value })}
        />
        <FieldError message={errors?.email} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-phone-${index}`}>
          {t("schoolForm.sponsorPhone", { n: number })}
        </Label>
        <Input
          id={`${idPrefix}-phone-${index}`}
          type="tel"
          value={value.phone}
          onChange={(event) => onChange({ ...value, phone: event.target.value })}
        />
        <FieldError message={errors?.phone} />
      </div>
    </div>
  );
}
