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

const OTHER = "__other__";

type SchoolSelectProps = {
  id?: string;
  label?: string;
  schools: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
};

export function SchoolSelect({
  id = "schoolName",
  label,
  schools,
  value,
  onChange,
  disabled,
  error,
}: SchoolSelectProps) {
  const { t } = useLanguage();
  const known = new Set(schools.map((s) => s.trim()).filter(Boolean));
  const isKnown = value.trim() !== "" && known.has(value.trim());
  const [mode, setMode] = useState<string>(
    !value.trim() ? "" : isKnown ? value.trim() : OTHER,
  );
  const [otherText, setOtherText] = useState(isKnown ? "" : value);

  useEffect(() => {
    const nextKnown = value.trim() !== "" && known.has(value.trim());
    setMode(!value.trim() ? "" : nextKnown ? value.trim() : OTHER);
    setOtherText(nextKnown ? "" : value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync from controlled value only
  }, [value, schools.join("|")]);

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label ?? t("form.school")}</Label>
      <Select
        value={mode || undefined}
        disabled={disabled}
        onValueChange={(next) => {
          setMode(next);
          if (next === OTHER) {
            onChange(otherText.trim());
          } else {
            setOtherText("");
            onChange(next);
          }
        }}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder={t("form.schoolPlaceholder")} />
        </SelectTrigger>
        <SelectContent>
          {schools.map((school) => (
            <SelectItem key={school} value={school}>
              {school}
            </SelectItem>
          ))}
          <SelectItem value={OTHER}>{t("form.other")}</SelectItem>
        </SelectContent>
      </Select>
      {mode === OTHER ? (
        <Input
          value={otherText}
          disabled={disabled}
          placeholder={t("form.schoolOther")}
          onChange={(e) => {
            setOtherText(e.target.value);
            onChange(e.target.value);
          }}
        />
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
