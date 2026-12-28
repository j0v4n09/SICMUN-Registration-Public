"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { ArrowRight, Plus, Trash } from "@phosphor-icons/react";
import { createSchoolDelegation } from "@/actions/schools";
import { W9DownloadLink } from "@/components/payment/check-payment-instructions";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/components/providers/language-provider";
import {
  CONFERENCES,
  asRegistrationConference,
  registrationConferenceValues,
  type Conference,
} from "@/lib/conferences";
import {
  FEES,
  priceLabel,
  schoolDelegationTotalCents,
} from "@/lib/registration-pricing";
import { EMPTY_SPONSOR_CONTACT } from "@/lib/sponsor-contacts";
import {
  createSchoolSchema,
  type CreateSchoolInput,
} from "@/lib/validations/registration";
import { SponsorContactFields } from "@/features/schools/components/sponsor-contact-fields";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

const EMPTY_ADVISOR = { name: "", email: "", phone: "" };

export function CreateSchoolForm({
  lockedConference,
  hasOtherDelegation = false,
}: {
  lockedConference?: Conference;
  hasOtherDelegation?: boolean;
}) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<CreateSchoolInput>({
    resolver: zodResolver(createSchoolSchema) as never,
    defaultValues: {
      name: "",
      conference: asRegistrationConference(lockedConference ?? "high_school"),
      address: "",
      city: "",
      state: "",
      country: "United States",
      zipCode: "",
      advisors: [
        { ...EMPTY_ADVISOR },
        { ...EMPTY_ADVISOR },
        { ...EMPTY_ADVISOR },
        { ...EMPTY_ADVISOR },
        { ...EMPTY_ADVISOR },
      ],
      contactEmail: "",
      contactPhone: "",
      studentRepName: "",
      studentRepEmail: "",
      paymentMethod: "card",
      preferredLanguage: locale === "es" ? "es" : "en",
      maxDelegates: 10,
      sponsorsAttending: 1,
      sponsorsCoveredByOtherDelegation: false,
      sponsorNames: [{ ...EMPTY_SPONSOR_CONTACT }],
      openToOnlineCommittees: false,
      dietaryNone: 10,
      dietaryVegetarian: 0,
      dietaryVegan: 0,
      dietaryOther: 0,
      dietaryOtherSpecify: "",
      experienceBeginner: 0,
      experienceIntermediate: 0,
      experienceAdvanced: 0,
      questionsConcerns: "",
      mediaPolicyAcknowledged: false,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "advisors",
  });

  const conference = form.watch("conference");
  const maxDelegates = Number(form.watch("maxDelegates") || 0);
  const sponsorsAttending = Number(form.watch("sponsorsAttending") || 0);
  const sponsorsCovered = form.watch("sponsorsCoveredByOtherDelegation") === true;
  const advisors = form.watch("advisors");
  const sponsorNames = form.watch("sponsorNames");

  useEffect(() => {
    const count = sponsorsCovered ? 0 : Math.max(0, sponsorsAttending);
    const current = form.getValues("sponsorNames") ?? [];
    if (current.length === count) return;
    form.setValue(
      "sponsorNames",
      Array.from(
        { length: count },
        (_, index) => current[index] ?? { ...EMPTY_SPONSOR_CONTACT },
      ),
      { shouldValidate: false },
    );
  }, [form, sponsorsAttending, sponsorsCovered]);

  const estimatedTotal = useMemo(
    () =>
      schoolDelegationTotalCents(maxDelegates, sponsorsAttending, {
        sponsorsCoveredByOtherDelegation: sponsorsCovered,
      }),
    [maxDelegates, sponsorsAttending, sponsorsCovered],
  );

  function onSubmit(values: CreateSchoolInput) {
    setError(null);
    const primary = values.advisors[0];
    const payload: CreateSchoolInput = {
      ...values,
      contactEmail: values.contactEmail || primary?.email || "",
      contactPhone: values.contactPhone || primary?.phone || "",
      advisors: values.advisors
        .filter((a) => a.name?.trim())
        .map((a) => ({
          name: a.name!.trim(),
          email: a.email ?? "",
          phone: a.phone ?? "",
        })),
    };
    startTransition(async () => {
      const result = await createSchoolDelegation(payload);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push(`/dashboard/sponsor?school=${result.data.schoolId}`);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="panel space-y-8 p-6 sm:p-8"
    >
      <div>
        <p className="eyebrow">{t("schoolForm.eyebrow")}</p>
        <h1 className="mt-4 font-heading text-3xl text-foreground">
          {t("schoolForm.title")}
        </h1>
        <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
          {t("schoolForm.body")}
        </p>
        <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">
          {t("form.payBeforeAssignments")}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("form.rosterSpreadsheetNote")}
        </p>
      </div>

      {!lockedConference ? (
        <Controller
          control={form.control}
          name="conference"
          render={({ field }) => (
            <div className="grid gap-3 sm:grid-cols-3">
              {registrationConferenceValues.map((key) => {
                const conf = CONFERENCES[key];
                const selected = field.value === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => field.onChange(key)}
                    className={`rounded-2xl border px-4 py-4 text-left transition-all duration-300 ${
                      selected
                        ? "border-primary bg-primary/5"
                        : "border-border/70 hover:border-primary/25"
                    }`}
                  >
                    <p className="text-base font-semibold">{conf.label}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {conf.description}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Conference:{" "}
          <span className="font-medium text-foreground">
            {CONFERENCES[conference].label}
          </span>
        </p>
      )}

      <div className="rounded-2xl bg-muted/40 p-4 text-sm">
        <p className="font-bold underline text-foreground">
          Discounted fees for Priority Registration ONLY
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          These rates apply only if payment is received (card) or your check is
          sent before October 11, 2026.
        </p>
        <dl className="mt-3 space-y-1 text-muted-foreground">
          <div className="flex justify-between gap-3">
            <dt>School fee</dt>
            <dd className="font-mono">{priceLabel(FEES.schoolFeeCents)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Per delegate × {maxDelegates}</dt>
            <dd className="font-mono">
              {priceLabel(FEES.schoolDelegateCents)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>
              Sponsors × {sponsorsAttending}
              {sponsorsCovered ? " (fee covered)" : ""}
            </dt>
            <dd className="font-mono">
              {sponsorsCovered
                ? priceLabel(0)
                : priceLabel(FEES.facultyCents)}
            </dd>
          </div>
        </dl>
        <p className="mt-3 font-mono text-xl font-semibold">
          Estimated total: {priceLabel(estimatedTotal)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          ${FEES.schoolDelegateCents / 100} per delegate + $
          {FEES.facultyCents / 100} per sponsor + $
          {FEES.schoolFeeCents / 100} school fee.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          School
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label>{t("form.preferredLanguage")}</Label>
            <Controller
              control={form.control}
              name="preferredLanguage"
              render={({ field }) => (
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
              )}
            />
            <FieldError
              message={form.formState.errors.preferredLanguage?.message}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">School name</Label>
            <Input id="name" {...form.register("name")} />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactEmail">Primary contact email</Label>
            <Input
              id="contactEmail"
              type="email"
              {...form.register("contactEmail")}
              placeholder={advisors?.[0]?.email || undefined}
            />
            <FieldError message={form.formState.errors.contactEmail?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactPhone">Primary contact phone</Label>
            <Input
              id="contactPhone"
              {...form.register("contactPhone")}
              placeholder={advisors?.[0]?.phone || undefined}
            />
            <FieldError message={form.formState.errors.contactPhone?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="studentRepName">Student representative (optional)</Label>
            <Input id="studentRepName" {...form.register("studentRepName")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="studentRepEmail">Student rep email (optional)</Label>
            <Input
              id="studentRepEmail"
              type="email"
              {...form.register("studentRepEmail")}
            />
            <FieldError
              message={form.formState.errors.studentRepEmail?.message}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("schoolForm.advisors")}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Faculty advisors for your program (up to 5). Stored for billing
              adjustments later.
            </p>
          </div>
          {fields.length < 5 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ ...EMPTY_ADVISOR })}
            >
              <Plus weight="bold" className="h-4 w-4" />
              Add advisor
            </Button>
          ) : null}
        </div>
        <div className="space-y-4">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="grid gap-3 rounded-2xl border border-border/60 bg-muted/10 p-4 sm:grid-cols-6"
            >
              <div className="space-y-2 sm:col-span-6">
                <div className="flex items-center justify-between">
                  <Label>Advisor {index + 1} name</Label>
                  {fields.length > 1 && index > 0 ? (
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => remove(index)}
                      aria-label={`Remove advisor ${index + 1}`}
                    >
                      <Trash weight="bold" className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
                <Input {...form.register(`advisors.${index}.name`)} />
                <FieldError
                  message={
                    form.formState.errors.advisors?.[index]?.name?.message
                  }
                />
              </div>
              <div className="space-y-2 sm:col-span-4">
                <Label>Email</Label>
                <Input
                  type="email"
                  {...form.register(`advisors.${index}.email`)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Phone</Label>
                <Input {...form.register(`advisors.${index}.phone`)} />
              </div>
            </div>
          ))}
        </div>
        <FieldError message={form.formState.errors.advisors?.message} />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Billing address
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="address">Street address</Label>
            <Input id="address" {...form.register("address")} />
            <FieldError message={form.formState.errors.address?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="city">City</Label>
            <Input id="city" {...form.register("city")} />
            <FieldError message={form.formState.errors.city?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="state">State</Label>
            <Input id="state" {...form.register("state")} />
            <FieldError message={form.formState.errors.state?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="zipCode">ZIP</Label>
            <Input id="zipCode" {...form.register("zipCode")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Input id="country" {...form.register("country")} />
            <FieldError message={form.formState.errors.country?.message} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Attendance & dietary preferences
        </h2>
        <p className="text-xs text-muted-foreground">
          {t("form.dietaryDisclaimer")}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="maxDelegates">{t("schoolForm.maxDelegates")}</Label>
            <Input
              id="maxDelegates"
              type="number"
              min={1}
              {...form.register("maxDelegates")}
            />
            <FieldError message={form.formState.errors.maxDelegates?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sponsorsAttending">
              {t("schoolForm.additionalChaperones")}
            </Label>
            <Input
              id="sponsorsAttending"
              type="number"
              min={sponsorsCovered ? 0 : 1}
              disabled={sponsorsCovered}
              {...form.register("sponsorsAttending")}
            />
            <FieldError
              message={form.formState.errors.sponsorsAttending?.message}
            />
            <p className="text-xs text-muted-foreground">
              {t("schoolForm.sponsorsMinHint")} Each is charged{" "}
              {priceLabel(FEES.facultyCents)}.
            </p>
          </div>
          {hasOtherDelegation ? (
            <div className="sm:col-span-2">
              <Controller
                control={form.control}
                name="sponsorsCoveredByOtherDelegation"
                render={({ field }) => (
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4">
                    <Checkbox
                      checked={field.value === true}
                      onCheckedChange={(checked) => {
                        const on = checked === true;
                        field.onChange(on);
                        if (on) {
                          form.setValue("sponsorsAttending", 0);
                        } else if (
                          Number(form.getValues("sponsorsAttending") || 0) < 1
                        ) {
                          form.setValue("sponsorsAttending", 1);
                        }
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
                )}
              />
            </div>
          ) : null}
          {!sponsorsCovered && sponsorsAttending > 0 ? (
            <div className="space-y-3 sm:col-span-2">
              <div>
                <Label>{t("schoolForm.additionalChaperoneContacts")}</Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("schoolForm.sponsorNamesHint")}
                </p>
              </div>
              {Array.from({ length: sponsorsAttending }, (_, index) => (
                <SponsorContactFields
                  key={index}
                  index={index}
                  idPrefix="sponsor"
                  value={{
                    name: sponsorNames?.[index]?.name ?? "",
                    email: sponsorNames?.[index]?.email ?? "",
                    phone: sponsorNames?.[index]?.phone ?? "",
                  }}
                  onChange={(next) =>
                    form.setValue(`sponsorNames.${index}`, next, {
                      shouldValidate: true,
                    })
                  }
                  errors={{
                    name: form.formState.errors.sponsorNames?.[index]?.name
                      ?.message,
                    email: form.formState.errors.sponsorNames?.[index]?.email
                      ?.message,
                    phone: form.formState.errors.sponsorNames?.[index]?.phone
                      ?.message,
                  }}
                />
              ))}
              <FieldError
                message={form.formState.errors.sponsorNames?.message}
              />
            </div>
          ) : null}
          {(
            [
              ["dietaryNone", "No preference / none"],
              ["dietaryVegetarian", "Vegetarian"],
              ["dietaryVegan", "Vegan"],
              ["dietaryOther", "Other"],
            ] as const
          ).map(([name, label]) => (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>{label}</Label>
              <Input id={name} type="number" min={0} {...form.register(name)} />
            </div>
          ))}
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="dietaryOtherSpecify">Other dietary details</Label>
            <Input
              id="dietaryOtherSpecify"
              {...form.register("dietaryOtherSpecify")}
            />
            <FieldError
              message={form.formState.errors.dietaryOtherSpecify?.message}
            />
            <FieldError message={form.formState.errors.dietaryNone?.message} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Experience level
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("schoolForm.experienceOnly")}
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {(
            [
              ["experienceBeginner", "Beginner"],
              ["experienceIntermediate", "Intermediate"],
              ["experienceAdvanced", "Advanced"],
            ] as const
          ).map(([name, label]) => (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>{label}</Label>
              <Input id={name} type="number" min={0} {...form.register(name)} />
            </div>
          ))}
        </div>
        <FieldError
          message={form.formState.errors.experienceBeginner?.message}
        />
        <Controller
          control={form.control}
          name="openToOnlineCommittees"
          render={({ field }) => (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-muted/10 p-4">
              <Checkbox
                checked={field.value === true}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                className="mt-0.5"
              />
              <span className="text-sm leading-relaxed text-muted-foreground">
                {t("form.openToOnline")}
              </span>
            </label>
          )}
        />
        <div className="space-y-2">
          <Label htmlFor="questionsConcerns">Questions / concerns</Label>
          <Textarea
            id="questionsConcerns"
            rows={3}
            {...form.register("questionsConcerns")}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Payment
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("form.payBeforeAssignments")}
        </p>
        <Controller
          control={form.control}
          name="paymentMethod"
          render={({ field }) => (
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["card", "Card", "Pay later with Stripe on the sponsor dashboard"],
                  ["check", "Check", "We email invoice + mailing instructions now"],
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
        {form.watch("paymentMethod") === "check" ? (
          <p className="text-sm text-muted-foreground">
            After you submit, you will get a registration confirmation and a
            check invoice with mailing details. You will get another email when
            your check is marked received.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            After you submit, pay from the sponsor dashboard. You can switch to
            check there if needed.
          </p>
        )}
        <W9DownloadLink />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {t("form.mediaConsentTitle")}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("form.mediaPolicyAckSchoolIntro")}
        </p>
        <Controller
          control={form.control}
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
                {t("form.mediaPolicyAckSchoolBefore")}{" "}
                <Link
                  href="/media-consent"
                  className="underline underline-offset-2"
                  target="_blank"
                >
                  {t("form.mediaConsentLink")}
                </Link>
                {t("form.mediaPolicyAckSchoolAfter")}
              </span>
            </label>
          )}
        />
        <FieldError
          message={form.formState.errors.mediaPolicyAcknowledged?.message}
        />
      </section>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex flex-col gap-3 border-t border-border/60 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Confirm estimated amount:{" "}
          <span className="font-mono font-semibold text-foreground">
            {priceLabel(estimatedTotal)}
          </span>
        </p>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Saving…" : t("schoolForm.submit")}
          <ArrowRight weight="bold" className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
