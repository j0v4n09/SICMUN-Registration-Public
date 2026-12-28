"use client";

import { useState } from "react";
import { BorderBeamPanel } from "@/components/ui/border-beam-panel";
import { useLanguage } from "@/components/providers/language-provider";
import {
  REGISTRATION_WINDOWS,
  getCurrentFees,
  getFeesForWindow,
  getPricingWindowId,
  priceLabel,
  type PricingWindowId,
} from "@/lib/registration-pricing";
import { cn } from "@/lib/utils";
import type { MessageKey } from "@/lib/i18n/dictionaries";

const WINDOW_KEYS: Record<
  PricingWindowId,
  { label: MessageKey; note: MessageKey }
> = {
  priority: {
    label: "window.priority.label",
    note: "window.priority.note",
  },
  standard: {
    label: "window.standard.label",
    note: "window.standard.note",
  },
  late: {
    label: "window.late.label",
    note: "window.late.note",
  },
};

export function PricingWindowsPanel({
  className,
}: {
  className?: string;
}) {
  const { t } = useLanguage();
  const activeWindowId = getPricingWindowId();
  const [selectedWindowId, setSelectedWindowId] =
    useState<PricingWindowId>(activeWindowId);

  const fees =
    selectedWindowId === activeWindowId
      ? getCurrentFees()
      : getFeesForWindow(selectedWindowId);

  const feeRows = [
    [t("hub.feeIndependent"), fees.independentDelegateCents],
    [t("hub.feeSchoolDelegate"), fees.schoolDelegateCents],
    [t("hub.feeFaculty"), fees.facultyCents],
    [t("hub.feeSchool"), fees.schoolFeeCents],
  ] as const;

  return (
    <div className={cn("space-y-4", className)}>
      <p className="text-sm text-muted-foreground">
        {t("hub.pricingClickHint")}
      </p>
      <p className="text-sm font-medium text-foreground">
        {t("hub.pricingPayDateNote")}
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        {REGISTRATION_WINDOWS.map((window) => {
          const keys = WINDOW_KEYS[window.id];
          const selected = selectedWindowId === window.id;
          const isActive = activeWindowId === window.id;
          return (
            <button
              key={window.id}
              type="button"
              onClick={() => setSelectedWindowId(window.id)}
              aria-pressed={selected}
              className={cn(
                "rounded-xl border px-4 py-4 text-left transition-colors",
                selected
                  ? "border-primary bg-primary/5 ring-2 ring-primary/25"
                  : "border-border/60 bg-background hover:border-primary/35",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p
                  className={cn(
                    "text-sm",
                    window.id === "priority"
                      ? "font-bold underline text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {t(keys.label)}
                </p>
                {isActive ? (
                  <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {t("hub.pricingActiveNow")}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {window.dates}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t(keys.note)}
              </p>
            </button>
          );
        })}
      </div>

      <p className="text-sm text-muted-foreground">{t("hub.earlyNote")}</p>

      <BorderBeamPanel
        colors={["#3d9ad0", "#086db9"]}
        beams={2}
        thickness={2}
        radius={16}
        glow={false}
        className="p-5"
      >
        <p className="font-heading text-lg text-foreground">
          {t("hub.feesTitle")}
        </p>
        {selectedWindowId === "priority" ? (
          <p className="mt-2 text-sm font-bold underline text-foreground">
            {t("hub.feesPriorityBanner")}
          </p>
        ) : (
          <p className="mt-2 text-sm font-medium text-foreground">
            {t(WINDOW_KEYS[selectedWindowId].label)}
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          {t("hub.feesNote")}
        </p>
        <dl className="mt-4 space-y-2 text-sm">
          {feeRows.map(([label, cents]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-mono font-semibold text-foreground">
                {priceLabel(cents)}
              </dd>
            </div>
          ))}
        </dl>
      </BorderBeamPanel>
    </div>
  );
}
