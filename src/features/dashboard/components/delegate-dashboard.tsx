"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  CreditCard,
  IdentificationCard,
  ListNumbers,
  SealCheck,
  UsersThree,
} from "@phosphor-icons/react";
import { switchToSponsorAccount } from "@/actions/auth";
import type { DelegateRegistrationSummary } from "@/actions/registration";
import { CheckPaymentInstructions } from "@/components/payment/check-payment-instructions";
import {
  PaymentStatusBadge,
  RegistrationStatusBadge,
} from "@/components/payment/payment-status-badge";
import { Button } from "@/components/ui/button";
import { conferenceLabel } from "@/lib/conferences";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";
import { experienceLevelLabel } from "@/lib/committees";

interface DelegateDashboardProps {
  profileName: string;
  email: string;
  registration: DelegateRegistrationSummary | null;
}

const ease = [0.32, 0.72, 0, 1] as const;

function getNextStep(registration: DelegateRegistrationSummary | null) {
  if (!registration) {
    return {
      eyebrow: "Get started",
      title: "Complete your SICMUN registration",
      body: "Choose your conference, rank committees, and secure your seat in a few guided steps.",
      cta: "Start registration",
      href: "/register/independent",
    };
  }

  if (registration.registrationStatus === "draft") {
    return {
      eyebrow: "Almost there",
      title: "Finish your registration draft",
      body: "Your details are saved. Pick up where you left off and continue to payment.",
      cta: "Continue registration",
      href: "/register/independent",
    };
  }

  if (registration.registrationStatus === "pending_payment") {
    const awaitingCheck =
      registration.paymentMethod === "check" ||
      registration.latestPayment?.method === "check";
    return awaitingCheck
      ? {
          eyebrow: "Awaiting check",
          title: "Your seat is reserved pending the check",
          body: "We do not accept cash. Mail the check using the instructions below. Staff will mark it accepted once it arrives.",
          cta: null,
          href: null,
        }
      : {
          eyebrow: "Payment required",
          title: "Complete checkout to confirm your seat",
          body: "Your form is ready. Finish Stripe checkout to activate your registration.",
          cta: "Resume checkout",
          href: "/register/independent",
        };
  }

  if (registration.registrationStatus === "active" && !registration.assignment) {
    return {
      eyebrow: "You're confirmed",
      title: "Committee assignment coming soon",
      body: "Your registration is active. Assignments will appear here once the secretariat releases them.",
      cta: null,
      href: null,
    };
  }

  if (registration.assignment) {
    return {
      eyebrow: "Assignment live",
      title: registration.assignment.countryName
        ? `You're representing ${registration.assignment.countryName} in ${registration.assignment.committeeName}`
        : `You're in ${registration.assignment.committeeName}`,
      body: "Review your preferences and payment below. Bring a photo ID on conference day for check-in.",
      cta: null,
      href: null,
    };
  }

  return {
    eyebrow: "Dashboard",
    title: "Your SICMUN account",
    body: "Track registration, payment, and committee assignment from one place.",
    cta: null,
    href: null,
  };
}

function progressSteps(registration: DelegateRegistrationSummary | null) {
  const status = registration?.registrationStatus;
  const paid = registration?.latestPayment?.status === "paid";
  const assigned = Boolean(registration?.assignment);

  return [
    {
      id: "register",
      label: "Register",
      done: Boolean(registration) && status !== "cancelled",
    },
    {
      id: "pay",
      label: "Pay",
      done: paid || status === "active",
    },
    {
      id: "assign",
      label: "Assigned",
      done: assigned,
    },
    {
      id: "checkin",
      label: "Check-in",
      done: false,
    },
  ];
}

function Shell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("panel overflow-hidden", className)}>{children}</div>;
}

function SwitchToSponsor() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="rounded-2xl border border-border/70 bg-muted/20 px-4 py-4">
      <p className="text-sm font-medium text-foreground">
        Meant to register a school?
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        If this should be a sponsor account, switch now and start the school
        registration. An unpaid independent registration on this account is
        removed.
      </p>
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-3"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await switchToSponsorAccount();
            if (!result.success) {
              setError(result.error);
              return;
            }
            router.push("/register?path=school");
            router.refresh();
          });
        }}
      >
        {pending ? "Switching…" : "Switch to school sponsor"}
      </Button>
    </div>
  );
}

export function DelegateDashboard({
  profileName,
  email,
  registration,
}: DelegateDashboardProps) {
  const displayName =
    registration?.preferredName ||
    registration?.firstName ||
    profileName ||
    "Delegate";

  const next = getNextStep(registration);
  const steps = progressSteps(registration);
  const regStatus = registration?.registrationStatus ?? "not_started";

  return (
    <div className="relative min-h-[100dvh] bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          <Shell>
            <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.25fr_0.75fr] lg:p-10">
              <div>
                <p className="eyebrow">{next.eyebrow}</p>
                <h1 className="mt-4 max-w-xl font-heading text-3xl text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
                  Welcome back, {displayName}
                </h1>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {next.body}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{email}</p>

                {next.cta && next.href ? (
                  <Button asChild size="lg" className="mt-7">
                    <Link href={next.href}>
                      {next.cta}
                      <ArrowRight weight="bold" className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : registration?.registrationStatus === "active" ? (
                  <div className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-success">
                    <SealCheck weight="fill" className="h-4 w-4" />
                    Registration confirmed
                  </div>
                ) : null}
              </div>

              <div className="rounded-xl bg-muted/50 p-5 sm:p-6">
                <p className="text-sm text-muted-foreground">Your path</p>
                <ol className="mt-4 space-y-3">
                  {steps.map((step, index) => (
                    <li key={step.id} className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                          step.done
                            ? "bg-primary text-primary-foreground"
                            : "bg-background text-muted-foreground ring-1 ring-border",
                        )}
                      >
                        {step.done ? (
                          <CheckCircle weight="fill" className="h-4 w-4" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span
                        className={cn(
                          "text-sm",
                          step.done ? "font-medium text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {step.label}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </Shell>
        </motion.section>

        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Status",
              icon: IdentificationCard,
              content: (
                <RegistrationStatusBadge
                  className="mt-2"
                  status={regStatus === "not_started" ? "draft" : regStatus}
                  method={registration?.paymentMethod}
                />
              ),
            },
            {
              label: "Conference",
              icon: UsersThree,
              content: (
                <p className="mt-2 text-lg font-semibold tracking-tight">
                  {registration
                    ? conferenceLabel(registration.conference)
                    : "Not selected"}
                </p>
              ),
            },
            {
              label: "Payment",
              icon: CreditCard,
              content: registration?.latestPayment ? (
                <div className="mt-2 space-y-2">
                  <p className="font-mono text-lg font-semibold tracking-tight">
                    {formatCurrency(registration.latestPayment.amountCents)}
                  </p>
                  <PaymentStatusBadge
                    status={registration.latestPayment.status}
                    method={registration.latestPayment.method}
                  />
                </div>
              ) : (
                <p className="mt-2 text-lg font-semibold tracking-tight text-muted-foreground">
                  —
                </p>
              ),
            },
            {
              label: "School",
              icon: Buildings,
              content: (
                <p className="mt-2 text-lg font-semibold tracking-tight">
                  {registration?.schoolName ?? "Independent"}
                </p>
              ),
            },
          ].map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 110,
                damping: 18,
                delay: 0.08 + index * 0.05,
              }}
            >
              <Shell>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                      {item.label}
                    </p>
                    <item.icon weight="duotone" className="h-5 w-5 text-primary" />
                  </div>
                  {item.content}
                </div>
              </Shell>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease, delay: 0.12 }}
          >
            <Shell>
              <div className="p-6 sm:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      Registration details
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Profile, experience, and ranked committee preferences.
                    </p>
                    {registration?.registrationStatus !== "active" ? (
                      <div className="mt-4">
                        <SwitchToSponsor />
                      </div>
                    ) : null}
                  </div>
                  {!registration || registration.registrationStatus !== "active" ? (
                    <Button asChild>
                      <Link href="/register/independent">
                        {registration ? "Continue" : "Start"}
                        <ArrowRight weight="bold" className="h-4 w-4" />
                      </Link>
                    </Button>
                  ) : null}
                </div>

                {!registration ? (
                  <div className="mt-8 rounded-[1.5rem] border border-dashed border-border/80 bg-muted/20 px-5 py-12 text-center">
                    <IdentificationCard
                      weight="duotone"
                      className="mx-auto h-10 w-10 text-primary/70"
                    />
                    <p className="mt-4 text-sm font-medium">No registration yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Start independent registration or join via a school invite link.
                    </p>
                  </div>
                ) : (
                  <div className="mt-8 space-y-8">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        [
                          "Conference",
                          conferenceLabel(registration.conference),
                        ],
                        [
                          "Path",
                          registration.registrationType === "independent"
                            ? "Independent"
                            : "School delegation",
                        ],
                        [
                          "Full name",
                          `${registration.firstName} ${registration.lastName}`,
                        ],
                        ["Grade", registration.grade ?? "—"],
                        ["Country", registration.country ?? "—"],
                        [
                          "Experience",
                          experienceLevelLabel(registration.experienceLevel),
                        ],
                        [
                          "Dietary",
                          registration.dietaryRestrictions || "None listed",
                        ],
                        [
                          "Accessibility",
                          registration.accessibilityNeeds || "None listed",
                        ],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-2xl bg-muted/30 px-4 py-3"
                        >
                          <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                            {label}
                          </p>
                          <p className="mt-1 text-sm font-medium capitalize">
                            {value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div>
                      <div className="mb-3 flex items-center gap-2">
                        <ListNumbers
                          weight="duotone"
                          className="h-5 w-5 text-primary"
                        />
                        <h3 className="text-sm font-semibold">
                          Committee preferences
                        </h3>
                      </div>
                      {registration.preferences.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No preferences saved yet.
                        </p>
                      ) : (
                        <ol className="space-y-2">
                          {registration.preferences
                            .slice()
                            .sort((a, b) => a.rank - b.rank)
                            .map((pref) => (
                              <li
                                key={`${pref.committeeId}-${pref.rank}`}
                                className="flex items-center gap-3 rounded-2xl bg-muted/30 px-4 py-3"
                              >
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                                  {pref.rank}
                                </span>
                                <span className="text-sm font-medium">
                                  {pref.committeeName}
                                </span>
                              </li>
                            ))}
                        </ol>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Shell>
          </motion.div>

          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease, delay: 0.16 }}
            >
              <Shell>
                <div className="p-6">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    Committee
                  </p>
                  <h2 className="mt-2 text-lg font-semibold tracking-tight">
                    Assigned committee
                  </h2>
                  {registration?.assignment ? (
                    <div className="mt-5 rounded-[1.25rem] bg-primary/5 p-4">
                      <p className="text-xl font-semibold tracking-tight">
                        {registration.assignment.committeeName}
                      </p>
                      {registration.assignment.countryName ? (
                        <p className="mt-1 text-sm font-medium text-foreground">
                          Representing {registration.assignment.countryName}
                        </p>
                      ) : null}
                      <p className="mt-2 text-sm text-muted-foreground">
                        Your official assignment is live on this dashboard.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-[1.25rem] border border-dashed border-border/70 bg-muted/20 px-4 py-6">
                      <p className="text-sm text-muted-foreground">
                        Not released yet. Check back after the secretariat publishes
                        assignments.
                      </p>
                    </div>
                  )}
                </div>
              </Shell>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease, delay: 0.2 }}
            >
              <Shell>
                <div className="p-6">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    Billing
                  </p>
                  <h2 className="mt-2 text-lg font-semibold tracking-tight">
                    Payment
                  </h2>
                  {!registration?.latestPayment ? (
                    <p className="mt-4 text-sm text-muted-foreground">
                      No payments yet. Complete registration to checkout.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-2xl font-semibold tracking-tight">
                            {formatCurrency(
                              registration.latestPayment.amountCents,
                            )}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Invoice{" "}
                            <Link
                              href={`/invoice/${registration.latestPayment.id}?from=/dashboard/delegate`}
                              className="font-medium text-foreground underline-offset-2 hover:underline"
                            >
                              {registration.latestPayment.invoiceNumber}
                            </Link>
                          </p>
                        </div>
                        <PaymentStatusBadge
                          status={registration.latestPayment.status}
                          method={registration.latestPayment.method}
                        />
                      </div>

                      <dl className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 px-4 py-3 text-sm">
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Issued</dt>
                          <dd className="text-right font-medium">
                            {formatDateTime(
                              registration.latestPayment.createdAt,
                            )}
                          </dd>
                        </div>
                        {registration.latestPayment.status === "paid" ? (
                          <div className="flex justify-between gap-3">
                            <dt className="text-muted-foreground">Paid</dt>
                            <dd className="text-right font-medium">
                              {formatDateTime(
                                registration.latestPayment.updatedAt,
                              )}
                            </dd>
                          </div>
                        ) : null}
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Method</dt>
                          <dd className="text-right font-medium capitalize">
                            {registration.latestPayment.method}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">
                            Experience level
                          </dt>
                          <dd className="text-right font-medium">
                            {experienceLevelLabel(
                              registration.experienceLevel,
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt className="text-muted-foreground">Conference</dt>
                          <dd className="text-right font-medium">
                            {conferenceLabel(registration.conference)}
                          </dd>
                        </div>
                        {registration.preferences.length > 0 ? (
                          <div>
                            <dt className="text-muted-foreground">
                              Committee preferences
                            </dt>
                            <dd className="mt-1 space-y-1">
                              {registration.preferences
                                .slice()
                                .sort((a, b) => a.rank - b.rank)
                                .map((pref) => (
                                  <p
                                    key={`${pref.committeeId}-${pref.rank}`}
                                    className="text-xs font-medium"
                                  >
                                    {pref.rank}. {pref.committeeName}
                                  </p>
                                ))}
                            </dd>
                          </div>
                        ) : null}
                      </dl>

                      <Button size="sm" variant="outline" className="w-full" asChild>
                        <Link
                          href={`/invoice/${registration.latestPayment.id}?from=/dashboard/delegate`}
                        >
                          {registration.latestPayment.status === "paid"
                            ? "View receipt / invoice"
                            : "View invoice"}
                        </Link>
                      </Button>

                      {registration.latestPayment.status === "paid" ? (
                        <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
                          {registration.latestPayment.method === "check"
                            ? "Check received and accepted. Receipt emailed with W-9."
                            : `Receipt emailed to ${email}`}
                        </div>
                      ) : registration.latestPayment.method === "check" ? (
                        <CheckPaymentInstructions className="mt-1" />
                      ) : registration.registrationStatus ===
                        "pending_payment" ? (
                        <Button asChild className="w-full">
                          <Link href="/register/independent">
                            Resume checkout
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                  )}
                </div>
              </Shell>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
