"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DIETARY_OPTIONS,
  DIETARY_OTHER,
  composeDietaryValue,
  parseDietaryValue,
} from "@/lib/dietary";
import type { MessageKey } from "@/lib/i18n/dictionaries";

const DIETARY_LABEL_KEYS: Record<string, MessageKey> = {
  None: "dietary.none",
  Vegetarian: "dietary.vegetarian",
  Vegan: "dietary.vegan",
  "Gluten-free": "dietary.glutenFree",
  "Nut allergy": "dietary.nutAllergy",
  "Dairy-free": "dietary.dairyFree",
  Halal: "dietary.halal",
  Kosher: "dietary.kosher",
  Other: "dietary.other",
};

type DietarySelectProps = {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
};

export function DietarySelect({
  id = "dietaryRestrictions",
  label,
  value,
  onChange,
  disabled,
  error,
}: DietarySelectProps) {
  const { t } = useLanguage();
  const parsed = parseDietaryValue(value);
  const [selection, setSelection] = useState(parsed.selection);
  const [otherText, setOtherText] = useState(parsed.otherText);

  useEffect(() => {
    const next = parseDietaryValue(value);
    setSelection(next.selection);
    setOtherText(next.otherText);
  }, [value]);

  function update(nextSelection: string, nextOther: string) {
    setSelection(nextSelection);
    setOtherText(nextOther);
    onChange(composeDietaryValue(nextSelection, nextOther));
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label ?? t("form.dietary")}</Label>
      <Select
        value={selection}
        disabled={disabled}
        onValueChange={(next) => update(next, otherText)}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder={t("form.dietaryPlaceholder")} />
        </SelectTrigger>
        <SelectContent>
          {DIETARY_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {t(DIETARY_LABEL_KEYS[opt.value] ?? "dietary.other")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selection === DIETARY_OTHER ? (
        <Input
          value={otherText}
          disabled={disabled}
          placeholder={t("form.dietaryOther")}
          onChange={(e) => update(DIETARY_OTHER, e.target.value)}
        />
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
