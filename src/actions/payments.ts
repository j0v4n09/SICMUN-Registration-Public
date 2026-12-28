"use server";

import { and, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/supabase/server";
import { getStripe, getStripeCheckoutUrls, STRIPE_CONFIG } from "@/lib/stripe";
import { getAppOrigin } from "@/lib/app-url";
import { getRegistrationFeeCents } from "@/actions/registration";
import { conferenceLabel } from "@/lib/conferences";
import {
  getCurrentFees,
  getPricingWindowId,
  independentTotalCents,
  schoolDelegationTotalCents,
  billableSponsorCount,
} from "@/lib/registration-pricing";
import { additionalDelegatesSchema } from "@/lib/validations/registration";
import { sendPaymentInvoiceEmail } from "@/lib/emails/send-payment-invoice";

export type CheckoutResult =
  | { success: true; url: string }
  | { success: false; error: string };

export async function createDelegateCheckoutSession(
  delegateId: string,
): Promise<CheckoutResult> {
  try {
    const { user } = await getCurrentUser();

    if (!user || !user.email) {
      return { success: false, error: "You must be signed in to pay" };
    }

    const db = getDb();
    const [delegate] = await db
      .select()
      .from(schema.delegates)
      .where(eq(schema.delegates.id, delegateId))
      .limit(1);

    if (!delegate || delegate.profileId !== user.id) {
      return { success: false, error: "Registration not found" };
    }

    if (delegate.registrationStatus === "active") {
      return { success: false, error: "Registration is already paid" };
    }

    const path =
      delegate.registrationType === "independent"
        ? "independent"
        : "delegation";

    const extra = (delegate.extraDetails ?? {}) as {
      chaperoneCount?: number;
      paymentMethod?: string;
    };
    const chaperoneCount = Number(extra.chaperoneCount ?? 0);

    const baseAmountCents = await getRegistrationFeeCents({
      conference: delegate.conference,
      path,
    });

    const fees = getCurrentFees();
    const pricingWindow = getPricingWindowId();
    const amountCents =
      path === "independent"
        ? independentTotalCents(chaperoneCount, fees)
        : baseAmountCents;

    const stripe = getStripe();
    const urls = getStripeCheckoutUrls();
    const productName =
      path === "independent"
        ? `${conferenceLabel(delegate.conference)} Independent Registration`
        : `${conferenceLabel(delegate.conference)} Delegation Registration`;

    const lineItems: Array<{
      quantity: number;
      price_data: {
        currency: string;
        unit_amount: number;
        product_data: { name: string; description: string };
      };
    }> = [
      {
        quantity: 1,
        price_data: {
          currency: STRIPE_CONFIG.currency,
          unit_amount: amountCents,
          product_data: {
            name: productName,
            description:
              path === "independent"
                ? `Independent registration for ${delegate.firstName} ${delegate.lastName}${
                    chaperoneCount > 0 ? " (includes 1 chaperone)" : ""
                  }`
                : `Registration for ${delegate.firstName} ${delegate.lastName}`,
          },
        },
      },
    ];

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: delegate.id,
      line_items: lineItems,
      metadata: {
        delegateId: delegate.id,
        profileId: user.id,
        registrationType: delegate.registrationType,
        conference: delegate.conference,
        schoolId: delegate.schoolId ?? "",
        chaperoneCount: String(chaperoneCount),
        paymentMethod: extra.paymentMethod ?? "card",
        pricingWindow,
        independentDelegateCents: String(fees.independentDelegateCents),
      },
      success_url: urls.successUrl,
      cancel_url: `${urls.cancelUrl}?delegate_id=${delegate.id}`,
    });

    if (!session.url) {
      return {
        success: false,
        error: "Failed to create Stripe Checkout session",
      };
    }

    await db.insert(schema.payments).values({
      delegateId: delegate.id,
      schoolId: delegate.schoolId,
      stripeCheckoutSessionId: session.id,
      amountCents,
      currency: STRIPE_CONFIG.currency,
      status: "pending",
      metadata: {
        registrationType: delegate.registrationType,
        conference: delegate.conference,
        profileId: user.id,
        chaperoneCount,
        pricingWindow,
        independentDelegateCents: fees.independentDelegateCents,
      },
    });

    await db
      .update(schema.delegates)
      .set({
        registrationStatus: "pending_payment",
        updatedAt: new Date(),
      })
      .where(eq(schema.delegates.id, delegate.id));

    return { success: true, url: session.url };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to start checkout. Please try again.",
    };
  }
}

/** @deprecated Use createDelegateCheckoutSession */
export async function createIndependentCheckoutSession(
  delegateId: string,
): Promise<CheckoutResult> {
  return createDelegateCheckoutSession(delegateId);
}

export async function createSchoolCheckoutSession(
  schoolId: string,
): Promise<CheckoutResult> {
  try {
    const { user } = await getCurrentUser();

    if (!user || !user.email) {
      return { success: false, error: "You must be signed in to pay" };
    }

    const db = getDb();
    const [school] = await db
      .select()
      .from(schema.schools)
      .where(eq(schema.schools.id, schoolId))
      .limit(1);

    if (!school || school.sponsorId !== user.id) {
      return { success: false, error: "School not found" };
    }

    const delegateCount = Number(school.maxDelegates ?? 0);
    if (delegateCount < 1) {
      return {
        success: false,
        error: "Set your number of delegates before paying",
      };
    }

    const [existingPaid] = await db
      .select({ id: schema.payments.id })
      .from(schema.payments)
      .where(
        and(
          eq(schema.payments.schoolId, schoolId),
          eq(schema.payments.status, "paid"),
        ),
      )
      .limit(1);

    if (existingPaid) {
      return { success: false, error: "This delegation is already paid" };
    }

    const details = (school.registrationDetails ?? {}) as {
      sponsorsAttending?: number;
      paymentMethod?: string;
      sponsorsCoveredByOtherDelegation?: boolean;
    };
    const fees = getCurrentFees();
    const pricingWindow = getPricingWindowId();
    const sponsorsAttending = Number(details.sponsorsAttending ?? 0);
    const sponsorsCovered = Boolean(details.sponsorsCoveredByOtherDelegation);
    const includeSchoolFee = true;
    const amountCents = schoolDelegationTotalCents(
      delegateCount,
      sponsorsAttending,
      {
        includeSchoolFee,
        sponsorsCoveredByOtherDelegation: sponsorsCovered,
        fees,
      },
    );

    const stripe = getStripe();
    const urls = getStripeCheckoutUrls();
    const origin = getAppOrigin();

    const lineItems: Array<{
      quantity: number;
      price_data: {
        currency: string;
        unit_amount: number;
        product_data: { name: string; description: string };
      };
    }> = [
      {
        quantity: 1,
        price_data: {
          currency: STRIPE_CONFIG.currency,
          unit_amount: fees.schoolFeeCents,
          product_data: {
            name: "School registration fee",
            description: `${school.name} — one-time school fee`,
          },
        },
      },
      {
        quantity: delegateCount,
        price_data: {
          currency: STRIPE_CONFIG.currency,
          unit_amount: fees.schoolDelegateCents,
          product_data: {
            name: `${conferenceLabel(school.conference)} School Delegate`,
            description: `${school.name} — ${delegateCount} delegate seats`,
          },
        },
      },
    ];

    if (sponsorsAttending > 0 && !sponsorsCovered) {
      lineItems.push({
        quantity: sponsorsAttending,
        price_data: {
          currency: STRIPE_CONFIG.currency,
          unit_amount: fees.facultyCents,
          product_data: {
            name: `${conferenceLabel(school.conference)} Sponsor`,
            description: "Sponsor / chaperone attendance",
          },
        },
      });
    }

    const sponsorsBilled = billableSponsorCount(
      sponsorsAttending,
      sponsorsCovered,
    );

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: school.id,
      line_items: lineItems,
      metadata: {
        checkoutType: "school",
        schoolId: school.id,
        profileId: user.id,
        registrationType: "delegation_school_pay",
        conference: school.conference,
        studentCount: String(delegateCount),
        sponsorsAttending: String(sponsorsBilled),
        sponsorsCoveredByOtherDelegation: sponsorsCovered ? "true" : "false",
        pricingWindow,
        paymentMethod: details.paymentMethod ?? "card",
        includedSchoolFee: "true",
        schoolFeeCents: String(fees.schoolFeeCents),
        schoolDelegateCents: String(fees.schoolDelegateCents),
        facultyCents: String(fees.facultyCents),
      },
      success_url: urls.successUrl,
      cancel_url: `${origin}/dashboard/sponsor?school=${school.id}`,
    });

    if (!session.url) {
      return {
        success: false,
        error: "Failed to create Stripe Checkout session",
      };
    }

    await db.insert(schema.payments).values({
      delegateId: null,
      schoolId: school.id,
      stripeCheckoutSessionId: session.id,
      amountCents,
      currency: STRIPE_CONFIG.currency,
      status: "pending",
      metadata: {
        checkoutType: "school",
        registrationType: "delegation_school_pay",
        conference: school.conference,
        profileId: user.id,
        studentCount: delegateCount,
        sponsorsAttending: sponsorsBilled,
        sponsorsCoveredByOtherDelegation: sponsorsCovered,
        pricingWindow,
        includedSchoolFee: includeSchoolFee,
        schoolFeeCents: fees.schoolFeeCents,
        schoolDelegateCents: fees.schoolDelegateCents,
        facultyCents: fees.facultyCents,
      },
    });

    return { success: true, url: session.url };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to start checkout. Please try again.",
    };
  }
}

export type AdditionalDelegatesCheckoutResult =
  | { success: true; method: "card"; url: string }
  | { success: true; method: "check"; paymentId: string }
  | { success: false; error: string };

/** Charge only the current per-delegate fee for seats added after the school has paid. */
export async function createAdditionalDelegatesCheckout(
  input: unknown,
): Promise<AdditionalDelegatesCheckoutResult> {
  try {
    const { user } = await getCurrentUser();
    if (!user?.email) {
      return { success: false, error: "You must be signed in to pay" };
    }

    const parsed = additionalDelegatesSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid delegate details",
      };
    }

    const data = parsed.data;
    const db = getDb();
    const [school] = await db
      .select()
      .from(schema.schools)
      .where(eq(schema.schools.id, data.schoolId))
      .limit(1);

    if (!school || school.sponsorId !== user.id) {
      return { success: false, error: "School not found" };
    }

    const [existingPaid] = await db
      .select({ id: schema.payments.id })
      .from(schema.payments)
      .where(
        and(
          eq(schema.payments.schoolId, school.id),
          eq(schema.payments.status, "paid"),
          sql`coalesce(${schema.payments.metadata}->>'checkoutType', '') <> 'school_additional_delegates'`,
        ),
      )
      .limit(1);

    if (!existingPaid) {
      return {
        success: false,
        error: "Pay the school registration before adding more delegates",
      };
    }

    const nextTotal = Number(school.maxDelegates ?? 0) + data.additionalDelegates;
    if (nextTotal > 200) {
      return {
        success: false,
        error: "A school can have at most 200 delegates",
      };
    }

    const fees = getCurrentFees();
    const pricingWindow = getPricingWindowId();
    const amountCents = data.additionalDelegates * fees.schoolDelegateCents;
    const metadata = {
      checkoutType: "school_additional_delegates",
      registrationType: "delegation_school_pay",
      schoolId: school.id,
      profileId: user.id,
      conference: school.conference,
      additionalDelegates: data.additionalDelegates,
      studentCount: data.additionalDelegates,
      sponsorsAttending: 0,
      includedSchoolFee: false,
      experienceBeginner: data.experienceBeginner,
      experienceIntermediate: data.experienceIntermediate,
      experienceAdvanced: data.experienceAdvanced,
      pricingWindow,
      paymentMethod: data.paymentMethod,
      schoolDelegateCents: fees.schoolDelegateCents,
      schoolFeeCents: 0,
      facultyCents: 0,
    };

    if (data.paymentMethod === "check") {
      const [existingCheck] = await db
        .select({ id: schema.payments.id })
        .from(schema.payments)
        .where(
          and(
            eq(schema.payments.schoolId, school.id),
            eq(schema.payments.status, "pending"),
            sql`${schema.payments.metadata}->>'checkoutType' = 'school_additional_delegates'`,
            sql`${schema.payments.metadata}->>'paymentMethod' = 'check'`,
          ),
        )
        .limit(1);

      const checkMetadata = { ...metadata, paymentMethod: "check" };
      let paymentId = existingCheck?.id;
      if (paymentId) {
        await db
          .update(schema.payments)
          .set({
            amountCents,
            metadata: checkMetadata,
            updatedAt: new Date(),
          })
          .where(eq(schema.payments.id, paymentId));
      } else {
        const [created] = await db
          .insert(schema.payments)
          .values({
            delegateId: null,
            schoolId: school.id,
            amountCents,
            currency: STRIPE_CONFIG.currency,
            status: "pending",
            metadata: checkMetadata,
          })
          .returning({ id: schema.payments.id });
        paymentId = created?.id;
      }

      if (!paymentId) {
        return { success: false, error: "Failed to create the check invoice" };
      }

      try {
        await sendPaymentInvoiceEmail({
          paymentId,
          variant: "pending_check",
        });
      } catch (emailError) {
        console.error("Failed to send additional-delegate invoice:", emailError);
      }

      return { success: true, method: "check", paymentId };
    }

    const stripe = getStripe();
    const urls = getStripeCheckoutUrls();
    const origin = getAppOrigin();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: school.id,
      line_items: [
        {
          quantity: data.additionalDelegates,
          price_data: {
            currency: STRIPE_CONFIG.currency,
            unit_amount: fees.schoolDelegateCents,
            product_data: {
              name: `${conferenceLabel(school.conference)} additional delegate`,
              description: `${school.name} — ${data.additionalDelegates} additional delegate seats`,
            },
          },
        },
      ],
      metadata: {
        checkoutType: "school_additional_delegates",
        schoolId: school.id,
        profileId: user.id,
        registrationType: "delegation_school_pay",
        conference: school.conference,
        additionalDelegates: String(data.additionalDelegates),
        studentCount: String(data.additionalDelegates),
        sponsorsAttending: "0",
        includedSchoolFee: "false",
        experienceBeginner: String(data.experienceBeginner),
        experienceIntermediate: String(data.experienceIntermediate),
        experienceAdvanced: String(data.experienceAdvanced),
        pricingWindow,
        paymentMethod: "card",
        schoolDelegateCents: String(fees.schoolDelegateCents),
      },
      success_url: urls.successUrl,
      cancel_url: `${origin}/dashboard/sponsor?school=${school.id}`,
    });

    if (!session.url) {
      return { success: false, error: "Failed to create Stripe Checkout session" };
    }

    await db.insert(schema.payments).values({
      delegateId: null,
      schoolId: school.id,
      stripeCheckoutSessionId: session.id,
      amountCents,
      currency: STRIPE_CONFIG.currency,
      status: "pending",
      metadata,
    });

    return { success: true, method: "card", url: session.url };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to start checkout. Please try again.",
    };
  }
}
