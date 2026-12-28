"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  ShieldCheck,
} from "@phosphor-icons/react";
import { DietarySelect } from "@/components/forms/dietary-select";
import { createDelegateCheckoutSession } from "@/actions/payments";
import { CheckPaymentInstructions } from "@/components/payment/check-payment-instructions";
import {
  getOpenCommittees,
  getRegistrationFeeCents,
  saveDelegationRegistration,
  saveIndependentRegistration,
  type CommitteeOption,
  type DelegateRegistrationSummary,
} from "@/actions/registration";
import { CommitteeRanker } from "@/features/registration/components/committee-ranker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CONFERENCES,
  asRegistrationConference,
  conferenceLabel,
  gradesForConference,
  registrationConferenceValues,
  type Conference,
  type RegistrationConference,
} from "@/lib/conferences";
import { formatCurrency } from "@/lib/utils";
import {
  independentTotalCents,
} from "@/lib/registration-pricing";
import {
  delegationRegistrationSchema,
  independentRegistrationSchema,
  type DelegationRegistrationInput,
  type IndependentRegistrationInput,
} from "@/lib/validations/registration";
import { useLanguage } from "@/components/providers/language-provider";
import type { MessageKey } from "@/lib/i18n/dictionaries";

const EXPERIENCE_KEYS = [
  {
    value: "beginner" as const,
    labelKey: "exp.beginner" as MessageKey,
    descKey: "exp.beginnerDesc" as MessageKey,
  },
  {
    value: "intermediate" as const,
    labelKey: "exp.intermediate" as MessageKey,
    descKey: "exp.intermediateDesc" as MessageKey,
  },
  {
    value: "advanced" as const,
    labelKey: "exp.advanced" as MessageKey,
    descKey: "exp.advancedDesc" as MessageKey,
  },
];

const STEP_KEYS: Array<{
  id: number;
  titleKey: MessageKey;
  descKey: MessageKey;
}> = [
  { id: 1, titleKey: "step.personal", descKey: "step.personalDesc" },
  { id: 2, titleKey: "step.contacts", descKey: "step.contactsDesc" },
  { id: 3, titleKey: "step.committees", descKey: "step.committeesDesc" },
  { id: 4, titleKey: "step.review", descKey: "step.reviewDesc" },
];

type WizardMode = "independent" | "delegation";

interface DelegateRegistrationWizardProps {
  mode: WizardMode;
  userEmail: string;
  initialCommittees: CommitteeOption[];
  initialFeeCents: number;
  existing?: DelegateRegistrationSummary | null;
  inviteToken?: string;
  lockedConference?: Conference;
  lockedSchoolName?: string;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function DelegateRegistrationWizard({
  mode,
  userEmail,
  initialCommittees,
  initialFeeCents,
  existing,
  inviteToken,
  lockedConference,
  lockedSchoolName,
}: DelegateRegistrationWizardProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const [step, setStep] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [committees, setCommittees] = useState(initialCommittees);
  const [feeCents, setFeeCents] = useState(initialFeeCents);

  const schema =
    mode === "independent"
      ? independentRegistrationSchema
      : delegationRegistrationSchema;

  const defaultValues = useMemo(() => {
    const shared = {
      firstName: existing?.firstName ?? "",
      lastName: existing?.lastName ?? "",
      preferredName: existing?.preferredName ?? "",
      preferredLanguage:
        existing?.preferredLanguage === "es" || existing?.preferredLanguage === "en"
          ? existing.preferredLanguage
          : locale === "es"
            ? "es"
            : "en",
      phone: existing?.phone ?? "",
      country: existing?.country ?? "",
      grade: existing?.grade ?? "",
      dietaryRestrictions: existing?.dietaryRestrictions ?? "",
      accessibilityNeeds: existing?.accessibilityNeeds ?? "",
      emergencyContactName: existing?.emergencyContactName ?? "",
      emergencyContactPhone: existing?.emergencyContactPhone ?? "",
      guardianName: existing?.guardianName ?? "",
      guardianPhone: existing?.guardianPhone ?? "",
      guardianEmail: existing?.guardianEmail ?? "",
      experienceLevel: existing?.experienceLevel ?? "beginner",
      openToOnlineCommittees: false,
      committeePreferences:
        existing?.preferences.map((pref) => ({
          committeeId: pref.committeeId,
          rank: pref.rank,
        })) ?? [],
      policiesAccepted: Boolean(existing?.policiesAcceptedAt),
      mediaPolicyAcknowledged: Boolean(existing?.mediaPolicyAcknowledgedAt),
    };

    if (mode === "independent") {
      return {
        ...shared,
        schoolName: existing?.schoolName ?? "",
        conference: asRegistrationConference(
          existing?.conference ?? lockedConference ?? "high_school",
        ),
        chaperoneCount: 0,
        chaperones: [],
        paymentMethod: "card" as const,
        questionsConcerns: "",
        parentalConsent: false,
      } satisfies IndependentRegistrationInput;
    }

    return {
      ...shared,
      inviteToken: inviteToken ?? "",
    } satisfies DelegationRegistrationInput;
  }, [existing, inviteToken, locale, lockedConference, mode]);

  type WizardValues =
    | IndependentRegistrationInput
    | DelegationRegistrationInput;

  const form = useForm<WizardValues>({
    resolver: zodResolver(schema as never) as Resolver<WizardValues>,
    defaultValues,
    mode: "onTouched",
  });

  const {
    register,
    control,
    trigger,
    getValues,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const watched = watch();
  const conference: RegistrationConference = asRegistrationConference(
    mode === "independent"
      ? ((watched as IndependentRegistrationInput).conference ??
        lockedConference ??
        "high_school")
      : (lockedConference ?? existing?.conference ?? "high_school"),
  );

  const requiresParentalConsent =
    mode === "independent" && conference === "junior";

  const chaperoneCount =
    mode === "independent"
      ? Number((watched as IndependentRegistrationInput).chaperoneCount ?? 0)
      : 0;

  const displayFeeCents =
    mode === "independent"
      ? independentTotalCents(chaperoneCount)
      : feeCents;

  const paymentMethod =
    mode === "independent"
      ? ((watched as IndependentRegistrationInput).paymentMethod ?? "card")
      : "card";

  const gradeOptions = gradesForConference(conference);

  useEffect(() => {
    if (mode !== "independent") return;
    const current =
      ((getValues() as IndependentRegistrationInput).chaperones as
        | IndependentRegistrationInput["chaperones"]
        | undefined) ?? [];
    if (current.length === chaperoneCount) return;
    const next = Array.from({ length: chaperoneCount }, (_, index) => {
      return (
        current[index] ?? {
          name: "",
          email: "",
          phone: "",
        }
      );
    });
    setValue("chaperones" as never, next as never, { shouldValidate: false });
  }, [chaperoneCount, getValues, mode, setValue]);

  useEffect(() => {
    let cancelled = false;

    async function refreshConferenceData() {
      if (mode !== "independent") return;
      const [committeesResult, fee] = await Promise.all([
        getOpenCommittees(conference),
        getRegistrationFeeCents({ conference, path: "independent" }),
      ]);
      if (cancelled) return;
      if (committeesResult.success) {
        setCommittees(committeesResult.data);
        const validIds = new Set(committeesResult.data.map((c) => c.id));
        const current = getValues("committeePreferences") ?? [];
        setValue(
          "committeePreferences",
          current.filter((pref) => validIds.has(pref.committeeId)),
        );
      }
      setFeeCents(fee);
      const currentGrade = getValues("grade");
      if (currentGrade && !gradesForConference(conference).includes(currentGrade)) {
        setValue("grade", "");
      }
    }

    void refreshConferenceData();
    return () => {
      cancelled = true;
    };
  }, [conference, getValues, mode, setValue]);

  async function goNext() {
    setFormError(null);
    const fieldsByStep: Record<number, string[]> = {
      1:
        mode === "independent"
          ? [
              "conference",
              "firstName",
              "lastName",
              "preferredName",
              "preferredLanguage",
              "phone",
              "schoolName",
              "country",
              "grade",
            ]
          : [
              "firstName",
              "lastName",
              "preferredName",
              "preferredLanguage",
              "phone",
              "country",
              "grade",
            ],
      2:
        mode === "independent"
          ? [
              "dietaryRestrictions",
              "accessibilityNeeds",
              "emergencyContactName",
              "emergencyContactPhone",
              "guardianName",
              "guardianPhone",
              "guardianEmail",
              "chaperoneCount",
              "chaperones",
              "questionsConcerns",
            ]
          : [
              "dietaryRestrictions",
              "accessibilityNeeds",
              "emergencyContactName",
              "emergencyContactPhone",
              "guardianName",
              "guardianPhone",
              "guardianEmail",
            ],
      3: ["experienceLevel"],
      4:
        mode === "independent"
          ? requiresParentalConsent
            ? [
                "policiesAccepted",
                "mediaPolicyAcknowledged",
                "parentalConsent",
                "paymentMethod",
              ]
            : ["policiesAccepted", "mediaPolicyAcknowledged", "paymentMethod"]
          : ["policiesAccepted", "mediaPolicyAcknowledged"],
    };

    const valid = await trigger(fieldsByStep[step] as never, {
      shouldFocus: true,
    });
    if (!valid) return;
    setStep((current) => Math.min(4, current + 1));
  }

  function goBack() {
    setFormError(null);
    setStep((current) => Math.max(1, current - 1));
  }

  function onSubmit() {
    setFormError(null);
    startTransition(async () => {
      const values = getValues();
      const saved =
        mode === "independent"
          ? await saveIndependentRegistration(
              values as IndependentRegistrationInput,
            )
          : await saveDelegationRegistration({
              ...(values as unknown as DelegationRegistrationInput),
              inviteToken: inviteToken ?? "",
            });

      if (!saved.success) {
        setFormError(saved.error);
        return;
      }

      if (
        mode === "independent" &&
        (values as IndependentRegistrationInput).paymentMethod === "check"
      ) {
        router.push("/dashboard/delegate");
        return;
      }

      const checkout = await createDelegateCheckoutSession(saved.data.delegateId);
      if (!checkout.success) {
        setFormError(checkout.error);
        router.push("/dashboard/delegate");
        return;
      }

      window.location.href = checkout.url;
    });
  }

  if (existing?.registrationStatus === "active") {
    return (
      <div className="panel overflow-hidden">
        <div className="panel p-8 sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 text-success">
            <CheckCircle weight="duotone" className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight">
            Registration is active
          </h2>
          <p className="mt-2 max-w-[55ch] text-muted-foreground leading-relaxed">
            Your {conferenceLabel(existing.conference)} registration is paid and
            confirmed.
          </p>
          <Button className="mt-6" onClick={() => router.push("/dashboard/delegate")}>
            Open dashboard
            <ArrowRight weight="bold" className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
      <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
        <div>
          <span className="eyebrow">
            {mode === "independent"
              ? t("wizard.independentPath")
              : t("wizard.schoolPath")}
          </span>
          <h1 className="mt-4 font-heading text-3xl text-foreground sm:text-4xl">
            {mode === "independent"
              ? t("wizard.title")
              : `Join ${lockedSchoolName ?? "your school"}`}
          </h1>
          <p className="mt-3 max-w-[42ch] text-muted-foreground leading-relaxed">
            {mode === "independent"
              ? t("wizard.body")
              : `You are registering for ${conferenceLabel(conference)}. School is assigned from your invitation.`}
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {t("wizard.stepOf", { step, total: 4 })}
            </span>
            <span className="font-mono text-foreground">
              {Math.round((step / 4) * 100)}%
            </span>
          </div>
          <Progress value={step} max={4} />
          <ol className="space-y-3">
            {STEP_KEYS.map((item) => {
              const active = item.id === step;
              const complete = item.id < step;
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-300 ${
                    active ? "bg-primary/8" : ""
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                      complete
                        ? "bg-success text-white"
                        : active
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {complete ? (
                      <CheckCircle weight="bold" className="h-4 w-4" />
                    ) : (
                      item.id
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{t(item.titleKey)}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(item.descKey)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="panel overflow-hidden">
          <div className="rounded-xl bg-muted/60 px-5 py-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {conferenceLabel(conference)} fee
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-tight">
              {formatCurrency(displayFeeCents)}
            </p>
          </div>
        </div>
      </aside>

      <div className="panel overflow-hidden">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (step < 4) {
              void goNext();
              return;
            }
            onSubmit();
          }}
          className="panel p-6 sm:p-8"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -12, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 100, damping: 20 }}
              className="space-y-6"
            >
              {step === 1 ? (
                <>
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      Personal details
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Signed in as {userEmail}
                    </p>
                  </div>

                  {mode === "independent" ? (
                    <Controller
                      control={control}
                      name={"conference" as never}
                      render={({ field }) => (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {registrationConferenceValues.map((key) => {
                            const conf = CONFERENCES[key];
                            const selected = field.value === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => field.onChange(key)}
                                className={`rounded-2xl border px-4 py-3 text-left transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.99] ${
                                  selected
                                    ? "border-primary bg-primary/5"
                                    : "border-border/70 hover:border-primary/25"
                                }`}
                              >
                                <p className="text-sm font-semibold">
                                  {conf.label}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  Grades {conf.grades.join(", ")} ·{" "}
                                  {conf.audience}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    />
                  ) : (
                    <div className="rounded-2xl border border-border/60 bg-muted/15 px-4 py-3">
                      <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                        Assigned school
                      </p>
                      <p className="mt-1 text-sm font-medium">
                        {lockedSchoolName} · {conferenceLabel(conference)}
                      </p>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">{t("form.firstName")}</Label>
                      <Input id="firstName" {...register("firstName")} />
                      <FieldError message={errors.firstName?.message as string} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">{t("form.lastName")}</Label>
                      <Input id="lastName" {...register("lastName")} />
                      <FieldError message={errors.lastName?.message as string} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="preferredName">{t("form.preferredName")}</Label>
                    <Input id="preferredName" {...register("preferredName")} />
                  </div>
                  <Controller
                    control={control}
                    name="preferredLanguage"
                    render={({ field }) => (
                      <div className="space-y-2">
                        <Label>{t("form.preferredLanguage")}</Label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {(
                            [
                              ["en", "form.languageEnglish"],
                              ["es", "form.languageSpanish"],
                            ] as const
                          ).map(([value, labelKey]) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => field.onChange(value)}
                              aria-pressed={field.value === value}
                              className={`rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                                field.value === value
                                  ? "border-primary bg-primary/5"
                                  : "border-border/70 hover:border-primary/25"
                              }`}
                            >
                              {t(labelKey)}
                            </button>
                          ))}
                        </div>
                        <FieldError
                          message={errors.preferredLanguage?.message as string}
                        />
                      </div>
                    )}
                  />
                  <div className="space-y-2">
                    <Label htmlFor="phone">{t("form.phone")}</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+1 (312) 847-1928"
                      {...register("phone")}
                    />
                    <FieldError message={errors.phone?.message as string} />
                  </div>
                  {mode === "independent" ? (
                    <div className="space-y-2">
                      <Label htmlFor="schoolName">{t("form.school")}</Label>
                      <Input
                        id="schoolName"
                        placeholder={t("form.schoolOther")}
                        {...register("schoolName" as never)}
                      />
                      <FieldError
                        message={
                          (errors as { schoolName?: { message?: string } })
                            .schoolName?.message
                        }
                      />
                    </div>
                  ) : null}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="country">{t("form.country")}</Label>
                      <Input id="country" {...register("country")} />
                      <FieldError message={errors.country?.message as string} />
                    </div>
                    <div className="space-y-2">
                      <Label>Grade</Label>
                      <Controller
                        control={control}
                        name="grade"
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select grade" />
                            </SelectTrigger>
                            <SelectContent>
                              {gradeOptions.map((grade) => (
                                <SelectItem key={grade} value={grade}>
                                  Grade {grade}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      <FieldError message={errors.grade?.message as string} />
                    </div>
                  </div>
                </>
              ) : null}

              {step === 2 ? (
                <>
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      Safety & access
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Used only for conference logistics and emergencies.
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="dietaryRestrictions"
                    render={({ field }) => (
                      <div className="space-y-2">
                        <DietarySelect
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          error={
                            errors.dietaryRestrictions?.message as
                              | string
                              | undefined
                          }
                        />
                        <p className="text-xs text-muted-foreground">
                          {t("form.dietaryDisclaimer")}
                        </p>
                      </div>
                    )}
                  />
                  <div className="space-y-2">
                    <Label htmlFor="accessibilityNeeds">Accessibility needs</Label>
                    <Textarea
                      id="accessibilityNeeds"
                      {...register("accessibilityNeeds")}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="emergencyContactName">{t("form.emergencyName")}</Label>
                      <Input
                        id="emergencyContactName"
                        {...register("emergencyContactName")}
                      />
                      <FieldError
                        message={errors.emergencyContactName?.message as string}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergencyContactPhone">{t("form.emergencyPhone")}</Label>
                      <Input
                        id="emergencyContactPhone"
                        type="tel"
                        {...register("emergencyContactPhone")}
                      />
                      <FieldError
                        message={errors.emergencyContactPhone?.message as string}
                      />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                    <p className="text-sm font-medium">
                      {requiresParentalConsent
                        ? t("form.guardianRequiredTitle")
                        : t("form.guardianOptionalTitle")}
                    </p>
                    {requiresParentalConsent ? (
                      <p className="mt-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                        {t("form.msParentalNotice")}
                      </p>
                    ) : null}
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="guardianName">
                          {t("form.guardianName")}
                          {requiresParentalConsent ? " *" : ""}
                        </Label>
                        <Input id="guardianName" {...register("guardianName")} />
                        <FieldError
                          message={errors.guardianName?.message as string}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guardianPhone">
                          {t("form.guardianPhone")}
                          {requiresParentalConsent ? " *" : ""}
                        </Label>
                        <Input
                          id="guardianPhone"
                          type="tel"
                          {...register("guardianPhone")}
                        />
                        <FieldError
                          message={errors.guardianPhone?.message as string}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guardianEmail">
                          {t("form.guardianEmail")}
                          {requiresParentalConsent ? " *" : ""}
                        </Label>
                        <Input
                          id="guardianEmail"
                          type="email"
                          {...register("guardianEmail")}
                        />
                        <FieldError
                          message={errors.guardianEmail?.message as string}
                        />
                      </div>
                    </div>
                  </div>

                  {mode === "independent" ? (
                    <div className="space-y-4 rounded-2xl border border-border/70 bg-muted/20 p-4">
                      <div>
                        <p className="text-sm font-medium">Chaperone</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t("wizard.chaperoneIncluded")} {t("wizard.oneChaperoneMax")}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="chaperoneCount">Bring a chaperone?</Label>
                        <Input
                          id="chaperoneCount"
                          type="number"
                          min={0}
                          max={1}
                          {...register("chaperoneCount" as never)}
                        />
                      </div>
                      {Array.from({ length: Math.min(chaperoneCount, 1) }).map(
                        (_, index) => (
                          <div
                            key={`chaperone-${index}`}
                            className="grid gap-3 rounded-xl bg-background/70 p-3 sm:grid-cols-3"
                          >
                            <div className="space-y-2 sm:col-span-3">
                              <Label>Chaperone name</Label>
                              <Input
                                {...register(
                                  `chaperones.${index}.name` as never,
                                )}
                              />
                            </div>
                            <div className="space-y-2 sm:col-span-2">
                              <Label>Email</Label>
                              <Input
                                type="email"
                                {...register(
                                  `chaperones.${index}.email` as never,
                                )}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Phone</Label>
                              <Input
                                type="tel"
                                {...register(
                                  `chaperones.${index}.phone` as never,
                                )}
                              />
                            </div>
                          </div>
                        ),
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="questionsConcerns">
                          Questions / concerns
                        </Label>
                        <Textarea
                          id="questionsConcerns"
                          {...register("questionsConcerns" as never)}
                        />
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}

              {step === 3 ? (
                <>
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      Experience &amp; committee preferences
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Tell us your experience level
                      {committees.length > 0
                        ? `, then optionally rank committees for ${conferenceLabel(conference)}.`
                        : `. Committee lists will open later — you can continue without ranking.`}
                    </p>
                    <p className="mt-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                      {t("form.committeePrefsDisclaimer")}
                    </p>
                  </div>
                  <Controller
                    control={control}
                    name="experienceLevel"
                    render={({ field }) => (
                      <div className="grid gap-3">
                        {EXPERIENCE_KEYS.map((option) => {
                          const selected = field.value === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => field.onChange(option.value)}
                              className={`rounded-2xl border px-4 py-3 text-left transition-all duration-300 ${
                                selected
                                  ? "border-primary bg-primary/5"
                                  : "border-border/70"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <p className="text-sm font-medium">
                                  {t(option.labelKey)}
                                </p>
                                {selected ? (
                                  <Badge>{t("form.selected")}</Badge>
                                ) : null}
                              </div>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {t(option.descKey)}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  />
                  {mode === "independent" ? (
                    <Controller
                      control={control}
                      name={"openToOnlineCommittees" as never}
                      render={({ field }) => (
                        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4">
                          <Checkbox
                            checked={field.value === true}
                            onCheckedChange={(checked) =>
                              field.onChange(checked === true)
                            }
                            className="mt-0.5"
                          />
                          <span className="text-sm leading-relaxed text-muted-foreground">
                            {t("form.openToOnline")}
                          </span>
                        </label>
                      )}
                    />
                  ) : null}
                  <Controller
                    control={control}
                    name="committeePreferences"
                    render={({ field }) => (
                      <CommitteeRanker
                        committees={committees}
                        value={field.value ?? []}
                        onChange={field.onChange}
                        error={errors.committeePreferences?.message as string}
                      />
                    )}
                  />
                </>
              ) : null}

              {step === 4 ? (
                <>
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">
                      Review & pay
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Confirm details, accept policies, then continue to payment.
                    </p>
                    <p className="mt-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                      {t("form.payBeforeAssignments")}
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      ["Conference", conferenceLabel(conference)],
                      [
                        "Name",
                        `${watched.firstName ?? ""} ${watched.lastName ?? ""}`.trim(),
                      ],
                      [
                        "School",
                        mode === "independent"
                          ? (watched as IndependentRegistrationInput).schoolName
                          : lockedSchoolName,
                      ],
                      ["Grade", watched.grade],
                      [
                        t("form.preferredLanguage"),
                        watched.preferredLanguage === "es"
                          ? t("form.languageSpanish")
                          : t("form.languageEnglish"),
                      ],
                      ["Experience", watched.experienceLevel],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-2xl border border-border/60 bg-muted/15 px-4 py-3"
                      >
                        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                          {label}
                        </p>
                        <p className="mt-1 text-sm font-medium">{value || "—"}</p>
                      </div>
                    ))}
                  </div>
                  <Controller
                    control={control}
                    name="policiesAccepted"
                    render={({ field }) => (
                      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4">
                        <Checkbox
                          checked={field.value === true}
                          onCheckedChange={(checked) =>
                            field.onChange(checked === true)
                          }
                          className="mt-0.5"
                        />
                        <span className="text-sm leading-relaxed text-muted-foreground">
                          I accept the SICMUN{" "}
                          <Link
                            href="/code-of-conduct"
                            className="underline underline-offset-2"
                            target="_blank"
                          >
                            code of conduct
                          </Link>
                          ,{" "}
                          <Link
                            href="/privacy"
                            className="underline underline-offset-2"
                            target="_blank"
                          >
                            privacy policy
                          </Link>
                          , and refund policy.
                        </span>
                      </label>
                    )}
                  />
                  <FieldError
                    message={errors.policiesAccepted?.message as string}
                  />

                  <Controller
                    control={control}
                    name="mediaPolicyAcknowledged"
                    render={({ field }) => (
                      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4">
                        <Checkbox
                          checked={field.value === true}
                          onCheckedChange={(checked) =>
                            field.onChange(checked === true)
                          }
                          className="mt-0.5"
                        />
                        <span className="text-sm leading-relaxed text-muted-foreground">
                          {t("form.mediaPolicyAckIndependentBefore")}{" "}
                          <Link
                            href="/media-consent"
                            className="underline underline-offset-2"
                            target="_blank"
                          >
                            {t("form.mediaConsentLink")}
                          </Link>
                          {t("form.mediaPolicyAckIndependentAfter")}
                        </span>
                      </label>
                    )}
                  />
                  <FieldError
                    message={
                      (
                        errors as {
                          mediaPolicyAcknowledged?: { message?: string };
                        }
                      ).mediaPolicyAcknowledged?.message
                    }
                  />

                  {requiresParentalConsent ? (
                    <>
                      <Controller
                        control={control}
                        name={"parentalConsent" as never}
                        render={({ field }) => (
                          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4">
                            <Checkbox
                              checked={field.value === true}
                              onCheckedChange={(checked) =>
                                field.onChange(checked === true)
                              }
                              className="mt-0.5"
                            />
                            <span className="text-sm leading-relaxed text-muted-foreground">
                              {t("form.parentalConsent")}{" "}
                              <Link
                                href="/privacy"
                                className="underline underline-offset-2"
                                target="_blank"
                              >
                                {t("footer.privacy")}
                              </Link>
                              .
                            </span>
                          </label>
                        )}
                      />
                      <FieldError
                        message={
                          (errors as { parentalConsent?: { message?: string } })
                            .parentalConsent?.message
                        }
                      />
                    </>
                  ) : null}

                  {mode === "independent" ? (
                    <div className="space-y-3">
                      <Label>How would you like to pay?</Label>
                      <Controller
                        control={control}
                        name={"paymentMethod" as never}
                        render={({ field }) => (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {(
                              [
                                ["card", "Card", "Pay now with Stripe"],
                                ["check", "Check", "Mail a check to our office"],
                              ] as const
                            ).map(([value, label, hint]) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => field.onChange(value)}
                                aria-pressed={field.value === value}
                                className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
                                  field.value === value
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
                        )}
                      />
                      {paymentMethod === "check" ? (
                        <CheckPaymentInstructions memoHint="Include your name and conference on the memo line." />
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex items-start gap-3 rounded-2xl bg-secondary/60 px-4 py-3 text-sm">
                    <ShieldCheck
                      weight="duotone"
                      className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    />
                    <p>
                      {paymentMethod === "check" ? (
                        <>
                          Total due:{" "}
                          <span className="font-mono font-semibold">
                            {formatCurrency(displayFeeCents)}
                          </span>
                          . Mail a check using the instructions above. Your seat
                          activates once payment is received.
                        </>
                      ) : (
                        <>
                          Pay{" "}
                          <span className="font-mono font-semibold">
                            {formatCurrency(displayFeeCents)}
                          </span>{" "}
                          via Stripe. Registration activates after payment
                          confirmation.
                        </>
                      )}
                    </p>
                  </div>
                </>
              ) : null}
            </motion.div>
          </AnimatePresence>

          {formError ? (
            <div className="mt-6 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {formError}
            </div>
          ) : null}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-border/60 pt-6">
            <Button
              type="button"
              variant="ghost"
              onClick={goBack}
              disabled={step === 1 || isPending}
            >
              <ArrowLeft weight="bold" className="h-4 w-4" />
              {t("form.back")}
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-[140px]">
              {isPending ? (
                t("form.working")
              ) : step < 4 ? (
                <>
                  {t("form.continue")}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </>
              ) : paymentMethod === "check" ? (
                <>
                  {t("form.submit")}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </>
              ) : (
                <>
                  {t("form.payAmount", {
                    amount: formatCurrency(displayFeeCents),
                  })}
                  <ArrowRight weight="bold" className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
