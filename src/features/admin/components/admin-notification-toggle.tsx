"use client";

import { useState, useTransition } from "react";
import { setMyAdminNotificationPreference } from "@/actions/admin";
import { useLanguage } from "@/components/providers/language-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function AdminNotificationToggle({
  initialEnabled,
  email,
}: {
  initialEnabled: boolean;
  email: string;
}) {
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onToggle(next: boolean) {
    setMessage(null);
    setEnabled(next);
    startTransition(async () => {
      const result = await setMyAdminNotificationPreference(next);
      if (!result.success) {
        setEnabled(!next);
        setMessage(result.error);
        return;
      }
      setMessage(
        next
          ? t("admin.notifyOn", { email })
          : t("admin.notifyOff"),
      );
    });
  }

  return (
    <section className="panel space-y-3 p-6">
      <h2 className="font-heading text-lg text-foreground">
        {t("admin.notifyTitle")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("admin.notifyBody")}</p>
      <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/50 px-4 py-3">
        <Checkbox
          id="admin-notify"
          checked={enabled}
          disabled={isPending}
          onCheckedChange={(value) => onToggle(value === true)}
          className="mt-0.5"
        />
        <div className="space-y-1">
          <Label htmlFor="admin-notify" className="cursor-pointer font-medium">
            {t("admin.notifyLabel")}
          </Label>
          <p className="text-xs text-muted-foreground">{email}</p>
        </div>
      </div>
      {message ? (
        <p className="text-sm text-muted-foreground">{message}</p>
      ) : null}
    </section>
  );
}
