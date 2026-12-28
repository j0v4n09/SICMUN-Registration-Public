"use client";

import { useEffect } from "react";
import { X } from "@phosphor-icons/react";
import type { AdminDelegateDetail } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import {
  PaymentStatusBadge,
  RegistrationStatusBadge,
} from "@/components/payment/payment-status-badge";
import { Button } from "@/components/ui/button";
import { conferenceLabel } from "@/lib/conferences";
import { formatCurrency, formatDate } from "@/lib/utils";

const EMPTY = "—";

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm break-words">{value?.trim() ? value : EMPTY}</p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border/50 pt-5">
      <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function humanizeKey(key: string) {
  return key
    .replace(/[_-]/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (char) => char.toUpperCase());
}

function renderExtraValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return EMPTY;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function mediaPolicyLabel(extra: Record<string, unknown> | null | undefined) {
  if (!extra) return "Not provided";
  if (extra.mediaPolicyAcknowledged === true || extra.mediaPolicyAcknowledgedAt) {
    return "Policy acknowledged";
  }
  if (extra.mediaAuthorization === "authorize") return "I authorize (legacy)";
  if (extra.mediaAuthorization === "do_not_authorize") {
    return "I do not authorize (legacy)";
  }
  return "Not provided";
}

export function DelegateDetailDrawer({
  detail,
  isLoading,
  error,
  onClose,
}: {
  detail: AdminDelegateDetail | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const delegate = detail?.delegate;
  const extraEntries = Object.entries(
    detail?.delegate.extraDetails ?? {},
  ).filter(
    ([key]) =>
      key !== "mediaAuthorization" &&
      key !== "mediaAuthorizationAt" &&
      key !== "mediaPolicyAcknowledged" &&
      key !== "mediaPolicyAcknowledgedAt",
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close delegate details"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Delegate details"
        className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border/60 bg-card shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border/60 bg-card/95 px-6 py-5 backdrop-blur">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              {delegate
                ? `${delegate.firstName} ${delegate.lastName}`
                : "Delegate details"}
            </h2>
            {delegate ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="muted">
                  {conferenceLabel(delegate.conference)}
                </Badge>
                <RegistrationStatusBadge
                  status={delegate.registrationStatus}
                />
                {delegate.checkedInAt ? (
                  <Badge variant="success">Checked in</Badge>
                ) : null}
              </div>
            ) : null}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-5 px-6 py-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading details…</p>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : !detail || !delegate ? null : (
            <>
              <section className="grid gap-4 sm:grid-cols-2">
                <Field label="Preferred name" value={delegate.preferredName} />
                <Field label="Email" value={delegate.email} />
                <Field label="Phone" value={delegate.phone} />
                <Field label="Grade" value={delegate.grade} />
                <Field
                  label="Experience"
                  value={
                    delegate.experienceLevel
                      ? humanizeKey(delegate.experienceLevel)
                      : null
                  }
                />
                <Field label="Country" value={delegate.country} />
                <Field
                  label="Path"
                  value={
                    delegate.registrationType === "independent"
                      ? "Independent"
                      : "Delegation"
                  }
                />
                <Field
                  label="Registered"
                  value={formatDate(delegate.createdAt)}
                />
              </section>

              <Section title="Accommodations">
                <Field
                  label="Dietary restrictions"
                  value={delegate.dietaryRestrictions}
                />
                <Field
                  label="Accessibility needs"
                  value={delegate.accessibilityNeeds}
                />
              </Section>

              <Section title="Emergency contact">
                <Field label="Name" value={delegate.emergencyContactName} />
                <Field label="Phone" value={delegate.emergencyContactPhone} />
              </Section>

              <Section title="Parent or guardian">
                <Field label="Name" value={delegate.guardianName} />
                <Field label="Phone" value={delegate.guardianPhone} />
                <Field label="Email" value={delegate.guardianEmail} />
              </Section>

              <Section title="School">
                <Field
                  label="School"
                  value={detail.school?.name ?? delegate.schoolName}
                />
                <Field
                  label="Location"
                  value={
                    [detail.school?.city, detail.school?.state]
                      .filter(Boolean)
                      .join(", ") || null
                  }
                />
                <Field
                  label="Sponsor email"
                  value={detail.school?.contactEmail ?? null}
                />
                <Field
                  label="Sponsor phone"
                  value={detail.school?.contactPhone ?? null}
                />
              </Section>

              <Section title="Committee">
                <Field
                  label="Assignment"
                  value={detail.committee?.name ?? "Not assigned"}
                />
                <Field
                  label="Country"
                  value={detail.committee?.countryName ?? null}
                />
                <Field label="Topic" value={detail.committee?.topic ?? null} />
                <Field label="Chair" value={detail.committee?.chairName ?? null} />
                <Field
                  label="Preferences"
                  value={
                    detail.preferences.length
                      ? detail.preferences
                          .map((p) => `${p.rank}. ${p.committeeName}`)
                          .join(" · ")
                      : null
                  }
                />
              </Section>

              <Section title="Compliance">
                <Field
                  label="Policies accepted"
                  value={
                    delegate.policiesAcceptedAt
                      ? formatDate(delegate.policiesAcceptedAt)
                      : "Not accepted"
                  }
                />
                <Field
                  label="Image & voice policy"
                  value={mediaPolicyLabel(
                    detail?.delegate.extraDetails as
                      | Record<string, unknown>
                      | null
                      | undefined,
                  )}
                />
                <Field
                  label="Checked in"
                  value={
                    delegate.checkedInAt
                      ? formatDate(delegate.checkedInAt)
                      : "No"
                  }
                />
              </Section>

              {extraEntries.length > 0 ? (
                <Section title="Additional responses">
                  {extraEntries.map(([key, value]) => (
                    <Field
                      key={key}
                      label={humanizeKey(key)}
                      value={renderExtraValue(value)}
                    />
                  ))}
                </Section>
              ) : null}

              <section className="border-t border-border/50 pt-5">
                <h3 className="text-sm font-semibold tracking-tight">
                  Payments
                </h3>
                {detail.payments.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">
                    No payment records for this delegate.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {detail.payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex items-center justify-between rounded-xl border border-border/50 px-4 py-3 text-sm"
                      >
                        <span className="font-mono">
                          {formatCurrency(
                            payment.amountCents,
                            payment.currency.toUpperCase(),
                          )}
                        </span>
                        <span className="text-muted-foreground">
                          {formatDate(payment.createdAt)}
                        </span>
                        <PaymentStatusBadge
                          status={payment.status}
                          method={payment.method}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
