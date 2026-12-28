"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignOut } from "@phosphor-icons/react";
import { SponsorSchoolSlotsPanel } from "@/features/dashboard/components/sponsor-school-slots-panel";
import { useLanguage } from "@/components/providers/language-provider";
import { createSchoolCheckoutSession } from "@/actions/payments";
import { AddDelegatesPanel } from "@/features/dashboard/components/add-delegates-panel";
import { SponsorContactFields } from "@/features/schools/components/sponsor-contact-fields";
import { type SponsorContact } from "@/lib/sponsor-contacts";
import type { SchoolAssignmentSlotView } from "@/actions/school-assignments";
import {
  CheckPaymentInstructions,
  W9DownloadLink,
} from "@/components/payment/check-payment-instructions";
import {
  setSchoolPaymentMethod,
  saveSponsorContactNames,
  updateSchoolDelegationCounts,
  type SponsorSchoolSummary,
} from "@/actions/schools";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FEES,
  priceLabel,
  schoolDelegationTotalCents,
} from "@/lib/registration-pricing";
import { formatDateTime } from "@/lib/utils";
import { PaymentStatusBadge } from "@/components/payment/payment-status-badge";

type DelegateRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  grade: string | null;
  registrationStatus: string;
  paymentStatus: string | null;
  experienceLevel: string | null;
  dietaryRestrictions: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  committeePreferences: Array<{
    committeeId: string;
    committeeName: string;
    rank: number;
  }>;
};

interface SponsorDashboardProps {
  schools: SponsorSchoolSummary[];
  selectedSchoolId?: string;
  committees: Array<{
    id: string;
    name: string;
    description: string | null;
    topic: string | null;
    capacity: number;
    difficulty: string;
    conference?: string;
    language?: string;
  }>;
  assignmentSlots?: SchoolAssignmentSlotView[];
  detail?: {
    delegates: DelegateRow[];
    sponsorsAttending: number;
    sponsorsCoveredByOtherDelegation?: boolean;
    hasPaidDelegation?: boolean;
    sponsorNames?: SponsorContact[];
    paymentMethod: string | null;
    latestPayment: {
      id: string;
      invoiceNumber: string;
      status: string;
      amountCents: number;
      currency: string;
      createdAt: Date;
      updatedAt: Date;
      method: "card" | "check";
    } | null;
    experienceBreakdown: {
      beginner: number;
      intermediate: number;
      advanced: number;
    };
  } | null;
  email: string;
}

type CountsDraft = {
  maxDelegates: number;
  sponsorsAttending: number;
  sponsorsCoveredByOtherDelegation: boolean;
  experienceBeginner: number;
  experienceIntermediate: number;
  experienceAdvanced: number;
  sponsorNames: SponsorContact[];
};

function blankSponsor(contact?: SponsorContact): SponsorContact {
  return {
    name: contact?.name ?? "",
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
  };
}

function draftFromSelection(
  maxDelegates: number,
  sponsorsAttending: number,
  sponsorsCovered: boolean,
  experience: { beginner: number; intermediate: number; advanced: number },
  sponsorNames: SponsorContact[] = [],
): CountsDraft {
  const attending = sponsorsCovered
    ? Math.max(0, sponsorsAttending)
    : Math.max(1, sponsorsAttending);
  return {
    maxDelegates,
    sponsorsCoveredByOtherDelegation: sponsorsCovered,
    sponsorsAttending: attending,
    experienceBeginner: experience.beginner,
    experienceIntermediate: experience.intermediate,
    experienceAdvanced: experience.advanced,
    sponsorNames: Array.from({ length: attending }, (_, index) =>
      blankSponsor(sponsorNames[index]),
    ),
  };
}

export function SponsorDashboard({
  schools,
  selectedSchoolId,
  assignmentSlots = [],
  detail = null,
  email,
}: SponsorDashboardProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const selected =
    schools.find((school) => school.id === selectedSchoolId) ?? schools[0];

  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const storedPayMethod = detail?.paymentMethod === "check" ? "check" : "card";
  const [payMethod, setPayMethod] = useState<"card" | "check">(storedPayMethod);
  const [payMethodSchoolId, setPayMethodSchoolId] = useState(selectedSchoolId);
  if (payMethodSchoolId !== selectedSchoolId) {
    setPayMethodSchoolId(selectedSchoolId);
    setPayMethod(storedPayMethod);
  }

  const savedDelegateSeats = selected?.maxDelegates ?? 0;
  const savedSponsors = detail?.sponsorsAttending ?? 0;
  const savedSponsorsCovered = Boolean(
    detail?.sponsorsCoveredByOtherDelegation,
  );
  const savedExperience = detail?.experienceBreakdown ?? {
    beginner: 0,
    intermediate: 0,
    advanced: 0,
  };
  const savedSponsorNames = detail?.sponsorNames ?? [];
  const isPaid = Boolean(detail?.hasPaidDelegation);
  const hasOtherDelegation = schools.length > 1;

  const [countsDraft, setCountsDraft] = useState<CountsDraft>(() =>
    draftFromSelection(
      savedDelegateSeats,
      savedSponsors,
      savedSponsorsCovered,
      savedExperience,
      savedSponsorNames,
    ),
  );
  const [countsSchoolId, setCountsSchoolId] = useState(selectedSchoolId);
  const [countsSyncKey, setCountsSyncKey] = useState(
    `${savedDelegateSeats}-${savedSponsors}-${savedSponsorsCovered}-${savedExperience.beginner}-${savedExperience.intermediate}-${savedExperience.advanced}-${savedSponsorNames.map((sponsor) => `${sponsor.name}/${sponsor.email}/${sponsor.phone}`).join("|")}`,
  );
  const nextSyncKey = `${savedDelegateSeats}-${savedSponsors}-${savedSponsorsCovered}-${savedExperience.beginner}-${savedExperience.intermediate}-${savedExperience.advanced}-${savedSponsorNames.map((sponsor) => `${sponsor.name}/${sponsor.email}/${sponsor.phone}`).join("|")}`;
  if (countsSchoolId !== selectedSchoolId || countsSyncKey !== nextSyncKey) {
    setCountsSchoolId(selectedSchoolId);
    setCountsSyncKey(nextSyncKey);
    setCountsDraft(
      draftFromSelection(
        savedDelegateSeats,
        savedSponsors,
        savedSponsorsCovered,
        savedExperience,
        savedSponsorNames,
      ),
    );
  }

  const liveTotal = useMemo(
    () =>
      schoolDelegationTotalCents(
        countsDraft.maxDelegates,
        countsDraft.sponsorsAttending,
        {
          sponsorsCoveredByOtherDelegation:
            countsDraft.sponsorsCoveredByOtherDelegation,
        },
      ),
    [countsDraft],
  );

  const experienceTotal =
    countsDraft.experienceBeginner +
    countsDraft.experienceIntermediate +
    countsDraft.experienceAdvanced;
  const experienceMismatch =
    !isPaid && experienceTotal !== countsDraft.maxDelegates;

  if (!selected) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="panel p-8">
          <h1 className="text-2xl font-semibold tracking-tight">
            No school delegation yet
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Create a school delegation with your delegate counts and experience
            levels. Student names come later via spreadsheet.
          </p>
          <Button className="mt-6" asChild>
            <Link href="/register?path=school">Create school delegation</Link>
          </Button>
        </div>
      </div>
    );
  }

  function chooseMethod(method: "card" | "check") {
    setPayMethod(method);
    setMessage(null);
    startTransition(async () => {
      const result = await setSchoolPaymentMethod(selected!.id, method);
      setMessage(result.success ? null : result.error);
      if (result.success) router.refresh();
    });
  }

  function sponsorNamesReady(
    names: SponsorContact[],
    count: number,
    covered: boolean,
  ) {
    if (covered) return true;
    return (
      names.length === count &&
      names.every(
        (sponsor) =>
          sponsor.name.trim() &&
          sponsor.email.trim() &&
          sponsor.phone.trim().length >= 7,
      )
    );
  }

  function handlePay() {
    setMessage(null);
    if (
      !sponsorNamesReady(
        savedSponsorNames,
        savedSponsors,
        savedSponsorsCovered,
      )
    ) {
      setMessage(
        "Enter a name, email, and phone for each attending sponsor, then save them before paying.",
      );
      return;
    }
    startTransition(async () => {
      const result = await createSchoolCheckoutSession(selected!.id);
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      window.location.href = result.url;
    });
  }

  function handleSaveNames() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveSponsorContactNames({
        schoolId: selected!.id,
        sponsorNames: countsDraft.sponsorNames,
      });
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setMessage("Sponsor names saved.");
      router.refresh();
    });
  }

  function handleSaveCounts() {
    setMessage(null);
    if (
      !sponsorNamesReady(
        countsDraft.sponsorNames,
        countsDraft.sponsorsAttending,
        countsDraft.sponsorsCoveredByOtherDelegation,
      )
    ) {
      setMessage("Enter a name, email, and phone for each attending sponsor.");
      return;
    }
    startTransition(async () => {
      const result = await updateSchoolDelegationCounts({
        schoolId: selected!.id,
        maxDelegates: countsDraft.maxDelegates,
        sponsorsAttending: countsDraft.sponsorsAttending,
        sponsorsCoveredByOtherDelegation:
          countsDraft.sponsorsCoveredByOtherDelegation,
        experienceBeginner: countsDraft.experienceBeginner,
        experienceIntermediate: countsDraft.experienceIntermediate,
        experienceAdvanced: countsDraft.experienceAdvanced,
        sponsorNames: countsDraft.sponsorNames,
      });
      if (!result.success) {
        setMessage(result.error);
        return;
      }
      setMessage("Delegation counts updated.");
      router.refresh();
    });
  }

  function setCountField(key: keyof CountsDraft, raw: string) {
    const value = Number(raw);
    setCountsDraft((prev) => ({
      ...prev,
      [key]: Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0,
    }));
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{t("sponsor.title")}</p>
          <h1 className="mt-2 font-heading text-3xl text-foreground">
            {selected.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {selected.conferenceLabel} · Signed in as {email}
          </p>
        </div>
        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" size="sm">
            <SignOut weight="bold" className="h-4 w-4" />
            Sign out
          </Button>
        </form>
      </div>

      {schools.length > 1 ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {schools.map((school) => (
            <Button
              key={school.id}
              variant={school.id === selected.id ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={`/dashboard/sponsor?school=${school.id}`}>
                {school.conferenceLabel}
              </Link>
            </Button>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <Button variant="outline" size="sm" asChild>
            <Link href="/register?path=school">Add another conference</Link>
          </Button>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Delegates", savedDelegateSeats || "—"],
          ["Sponsors", savedSponsors],
          [
            "Payment",
            isPaid ? "Paid" : detail?.latestPayment ? "Pending" : "Unpaid",
          ],
        ].map(([label, value]) => (
          <div key={String(label)} className="panel p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {assignmentSlots.length > 0 && detail ? (
        <div className="mt-8">
          <SponsorSchoolSlotsPanel
            key={`${selected.id}-${assignmentSlots.map((s) => s.id).join(",")}`}
            schoolId={selected.id}
            slots={assignmentSlots}
            delegates={detail.delegates}
          />
        </div>
      ) : null}

      {!isPaid ? (
        <div className="panel mt-8 space-y-5 p-6">
          <div>
            <p className="font-heading text-lg text-foreground">
              Edit delegation before payment
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Change your delegate and sponsor counts anytime before you pay.
              Experience levels must add up to your total delegates. Student
              names still come later via spreadsheet.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-maxDelegates">Number of delegates</Label>
              <Input
                id="edit-maxDelegates"
                type="number"
                min={1}
                value={countsDraft.maxDelegates}
                onChange={(e) => setCountField("maxDelegates", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-sponsors">Sponsors attending</Label>
              <Input
                id="edit-sponsors"
                type="number"
                min={countsDraft.sponsorsCoveredByOtherDelegation ? 0 : 1}
                disabled={countsDraft.sponsorsCoveredByOtherDelegation}
                value={countsDraft.sponsorsAttending}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  const next = Number.isFinite(value)
                    ? Math.max(0, Math.floor(value))
                    : 0;
                  setCountsDraft((prev) => ({
                    ...prev,
                    sponsorsAttending: next,
                    sponsorNames: Array.from(
                      { length: next },
                      (_, index) => blankSponsor(prev.sponsorNames[index]),
                    ),
                  }));
                }}
              />
              <p className="text-xs text-muted-foreground">
                {t("schoolForm.sponsorsMinHint")}
              </p>
            </div>
          </div>

          {hasOtherDelegation ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4">
              <Checkbox
                checked={countsDraft.sponsorsCoveredByOtherDelegation}
                onCheckedChange={(checked) => {
                  const on = checked === true;
                  setCountsDraft((prev) => ({
                    ...prev,
                    sponsorsCoveredByOtherDelegation: on,
                    sponsorsAttending: on
                      ? 0
                      : Math.max(1, prev.sponsorsAttending),
                    sponsorNames: on
                      ? []
                      : Array.from(
                          { length: Math.max(1, prev.sponsorsAttending) },
                          (_, index) => blankSponsor(prev.sponsorNames[index]),
                        ),
                  }));
                }}
                className="mt-0.5"
              />
              <span className="space-y-1">
                <span className="block text-sm font-medium text-foreground">
                  {t("schoolForm.sponsorsCovered")}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {t("schoolForm.sponsorsCoveredHint")}
                </span>
              </span>
            </label>
          ) : null}

          {!countsDraft.sponsorsCoveredByOtherDelegation &&
          countsDraft.sponsorsAttending > 0 ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t("schoolForm.additionalChaperoneContacts")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("schoolForm.sponsorNamesHint")}
                </p>
              </div>
              {countsDraft.sponsorNames.map((sponsor, index) => (
                <SponsorContactFields
                  key={index}
                  index={index}
                  idPrefix="edit-sponsor"
                  value={sponsor}
                  onChange={(next) =>
                    setCountsDraft((prev) => {
                      const sponsorNames = [...prev.sponsorNames];
                      sponsorNames[index] = next;
                      return { ...prev, sponsorNames };
                    })
                  }
                />
              ))}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["experienceBeginner", "Beginner"],
                ["experienceIntermediate", "Intermediate"],
                ["experienceAdvanced", "Advanced"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`edit-${key}`}>{label}</Label>
                <Input
                  id={`edit-${key}`}
                  type="number"
                  min={0}
                  value={countsDraft[key]}
                  onChange={(e) => setCountField(key, e.target.value)}
                />
              </div>
            ))}
          </div>

          {experienceMismatch ? (
            <p className="text-sm text-destructive">
              Experience levels total {experienceTotal}, but you have{" "}
              {countsDraft.maxDelegates} delegates. Make these match before
              saving.
            </p>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Updated total:{" "}
              <span className="font-mono font-semibold text-foreground">
                {priceLabel(liveTotal)}
              </span>
            </p>
            <Button
              onClick={handleSaveCounts}
              disabled={isPending || experienceMismatch}
            >
              Save delegation changes
            </Button>
          </div>
        </div>
      ) : null}

      {isPaid && !savedSponsorsCovered && savedSponsors > 0 ? (
        <div className="panel mt-8 space-y-4 p-6">
          <div>
            <p className="font-heading text-lg text-foreground">
              {t("schoolForm.additionalChaperoneContacts")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("schoolForm.sponsorNamesHint")}
            </p>
          </div>
          {countsDraft.sponsorNames.map((sponsor, index) => (
            <SponsorContactFields
              key={index}
              index={index}
              idPrefix="paid-sponsor"
              value={sponsor}
              onChange={(next) =>
                setCountsDraft((prev) => {
                  const sponsorNames = [...prev.sponsorNames];
                  sponsorNames[index] = next;
                  return { ...prev, sponsorNames };
                })
              }
            />
          ))}
          <Button onClick={handleSaveNames} disabled={isPending}>
            Save sponsor contacts
          </Button>
        </div>
      ) : null}

      <div className="panel mt-8 space-y-5 p-6">
        <div>
          <p className="font-heading text-lg text-foreground">School payment</p>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            {t("form.payBeforeAssignments")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {priceLabel(FEES.schoolFeeCents)} school fee +{" "}
            {priceLabel(FEES.schoolDelegateCents)} × {savedDelegateSeats}{" "}
            delegates
            {savedSponsorsCovered
              ? " · sponsor fee covered by another delegation"
              : savedSponsors > 0
                ? ` + ${priceLabel(FEES.facultyCents)} × ${savedSponsors} sponsors`
                : ""}
          </p>
          <p className="mt-2 font-mono text-xl font-semibold">
            {priceLabel(
              schoolDelegationTotalCents(savedDelegateSeats, savedSponsors, {
                sponsorsCoveredByOtherDelegation: savedSponsorsCovered,
              }),
            )}
          </p>
        </div>

        {detail ? (
          <dl className="grid gap-2 rounded-2xl border border-border/60 bg-muted/20 px-4 py-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Delegate seats</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {savedDelegateSeats}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Sponsors attending</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {savedSponsors}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Experience mix</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                Beginner {detail.experienceBreakdown.beginner} · Intermediate{" "}
                {detail.experienceBreakdown.intermediate} · Advanced{" "}
                {detail.experienceBreakdown.advanced}
              </dd>
            </div>
            {detail.latestPayment ? (
              <>
                <div>
                  <dt className="text-muted-foreground">Invoice</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    <Link
                      href={`/invoice/${detail.latestPayment.id}?from=/dashboard/sponsor`}
                      className="underline-offset-2 hover:underline"
                    >
                      {detail.latestPayment.invoiceNumber}
                    </Link>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="mt-0.5">
                    <PaymentStatusBadge
                      status={
                        detail.latestPayment.status as
                          | "pending"
                          | "paid"
                          | "failed"
                          | "cancelled"
                          | "refunded"
                      }
                      method={detail.latestPayment.method}
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Issued</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatDateTime(detail.latestPayment.createdAt)}
                  </dd>
                </div>
                {detail.latestPayment.status === "paid" ? (
                  <div>
                    <dt className="text-muted-foreground">Paid</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatDateTime(detail.latestPayment.updatedAt)}
                    </dd>
                  </div>
                ) : null}
                <div className="sm:col-span-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      href={`/invoice/${detail.latestPayment.id}?from=/dashboard/sponsor`}
                    >
                      {detail.latestPayment.status === "paid"
                        ? "View receipt / invoice"
                        : "View invoice"}
                    </Link>
                  </Button>
                </div>
              </>
            ) : null}
          </dl>
        ) : null}

        {isPaid ? (
          <p className="text-sm text-muted-foreground">
            School and sponsor fees for this delegation are paid. You can add
            more delegates below.
          </p>
        ) : (
          <>
            <div>
              <p className="text-sm font-medium text-foreground">
                How would you like to pay?
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ["card", "Card", "Pay now with Stripe"],
                    ["check", "Check", "Mail a check to our office"],
                  ] as const
                ).map(([value, label, hint]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => chooseMethod(value)}
                    aria-pressed={payMethod === value}
                    className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
                      payMethod === value
                        ? "border-primary bg-primary/5"
                        : "border-border/70 hover:border-primary/35"
                    }`}
                  >
                    <span className="block text-sm font-medium text-foreground">
                      {label}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {hint}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {payMethod === "check" ? (
              <div className="space-y-3">
                <CheckPaymentInstructions
                  memoHint={`Include "${selected.name}" and ${selected.conferenceLabel} on the memo line.`}
                />
                <p className="rounded-2xl border border-border/60 bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
                  This delegation will show as awaiting check until staff
                  receive the check and mark it accepted in the admin
                  dashboard.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  Card payments are processed by Stripe. <W9DownloadLink />
                </p>
                <Button size="lg" onClick={handlePay} disabled={isPending}>
                  Pay{" "}
                  {priceLabel(
                    schoolDelegationTotalCents(
                      savedDelegateSeats,
                      savedSponsors,
                      {
                        sponsorsCoveredByOtherDelegation: savedSponsorsCovered,
                      },
                    ),
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {isPaid && selected ? (
        <AddDelegatesPanel
          schoolId={selected.id}
          conferenceLabel={selected.conferenceLabel}
        />
      ) : null}

      <div className="panel mt-8 space-y-3 p-6">
        <h2 className="font-heading text-xl text-foreground">
          {t("sponsor.nextStepsTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("sponsor.nextStepsBody")}
        </p>
      </div>

      {message ? (
        <div className="mt-6 rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm">
          {message}
        </div>
      ) : null}
    </div>
  );
}
