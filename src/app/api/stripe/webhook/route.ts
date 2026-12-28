import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { and, eq, inArray, ne } from "drizzle-orm";
import type Stripe from "stripe";
import { getDb, schema } from "@/db";
import { getStripe } from "@/lib/stripe";
import { sendPaymentInvoiceEmail } from "@/lib/emails/send-payment-invoice";
import { applyAdditionalDelegateSeats } from "@/lib/payments/apply-additional-delegates";

async function handleSchoolCheckoutCompleted(
  session: Stripe.Checkout.Session,
) {
  const schoolId = session.metadata?.schoolId;
  if (!schoolId) {
    console.error("school checkout missing schoolId metadata");
    return;
  }

  const db = getDb();
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

  const [payment] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.stripeCheckoutSessionId, session.id))
    .limit(1);

  if (payment) {
    if (payment.status === "paid") {
      await applyAdditionalDelegateSeats(payment.id);
      return;
    }
    if (payment.status === "cancelled") {
      return;
    }
    await db
      .update(schema.payments)
      .set({
        status: "paid",
        stripePaymentIntentId: paymentIntentId,
        updatedAt: new Date(),
      })
      .where(eq(schema.payments.id, payment.id));
    await applyAdditionalDelegateSeats(payment.id);
  } else {
    const [created] = await db
      .insert(schema.payments)
      .values({
        schoolId,
        stripeCheckoutSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
        amountCents: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        status: "paid",
        metadata: session.metadata ?? {},
      })
      .returning({ id: schema.payments.id });
    if (created) {
      await applyAdditionalDelegateSeats(created.id);
    }
  }

  const metaIds = payment?.metadata as
    | { unpaidDelegateIds?: string[] }
    | undefined;
  const unpaidIds = metaIds?.unpaidDelegateIds;

  if (unpaidIds && unpaidIds.length > 0) {
    await db
      .update(schema.delegates)
      .set({
        registrationStatus: "active",
        updatedAt: new Date(),
      })
      .where(inArray(schema.delegates.id, unpaidIds));
  } else {
    await db
      .update(schema.delegates)
      .set({
        registrationStatus: "active",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.delegates.schoolId, schoolId),
          ne(schema.delegates.registrationStatus, "active"),
        ),
      );
  }

  const [school] = await db
    .select()
    .from(schema.schools)
    .where(eq(schema.schools.id, schoolId))
    .limit(1);

  const [savedPayment] = await db
    .select({ id: schema.payments.id })
    .from(schema.payments)
    .where(eq(schema.payments.stripeCheckoutSessionId, session.id))
    .limit(1);

  if (!savedPayment?.id || !school?.contactEmail) {
    return;
  }

  try {
    await sendPaymentInvoiceEmail({
      paymentId: savedPayment.id,
      variant: "paid",
    });
  } catch (emailError) {
    console.error("Failed to send school invoice email:", emailError);
  }
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  if (
    session.metadata?.checkoutType === "school" ||
    (session.metadata?.schoolId && !session.metadata?.delegateId)
  ) {
    await handleSchoolCheckoutCompleted(session);
    return;
  }

  const delegateId = session.metadata?.delegateId;
  if (!delegateId) {
    console.error("checkout.session.completed missing delegateId metadata");
    return;
  }

  const db = getDb();

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

  const [payment] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.stripeCheckoutSessionId, session.id))
    .limit(1);

  if (payment) {
    if (payment.status === "paid") {
      return;
    }

    await db
      .update(schema.payments)
      .set({
        status: "paid",
        stripePaymentIntentId: paymentIntentId,
        updatedAt: new Date(),
      })
      .where(eq(schema.payments.id, payment.id));
  } else {
    await db.insert(schema.payments).values({
      delegateId,
      stripeCheckoutSessionId: session.id,
      stripePaymentIntentId: paymentIntentId,
      amountCents: session.amount_total ?? 0,
      currency: session.currency ?? "usd",
      status: "paid",
      metadata: session.metadata ?? {},
    });
  }

  await db
    .update(schema.delegates)
    .set({
      registrationStatus: "active",
      updatedAt: new Date(),
    })
    .where(eq(schema.delegates.id, delegateId));

  const [delegate] = await db
    .select()
    .from(schema.delegates)
    .where(eq(schema.delegates.id, delegateId))
    .limit(1);

  const [savedPayment] = await db
    .select({ id: schema.payments.id })
    .from(schema.payments)
    .where(eq(schema.payments.stripeCheckoutSessionId, session.id))
    .limit(1);

  if (!savedPayment?.id || !delegate?.email) {
    return;
  }

  try {
    await sendPaymentInvoiceEmail({
      paymentId: savedPayment.id,
      variant: "paid",
    });
  } catch (emailError) {
    console.error("Failed to send invoice email:", emailError);
  }
}

async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  const db = getDb();
  const sessionId = paymentIntent.metadata?.checkout_session_id;

  if (sessionId) {
    await db
      .update(schema.payments)
      .set({ status: "failed", updatedAt: new Date() })
      .where(eq(schema.payments.stripeCheckoutSessionId, sessionId));
    return;
  }

  await db
    .update(schema.payments)
    .set({ status: "failed", updatedAt: new Date() })
    .where(eq(schema.payments.stripePaymentIntentId, paymentIntent.id));
}

/** Payment reconciliation plus two Resend calls; the 10s default is tight. */
export const maxDuration = 30;

export async function POST(request: Request) {
  const body = await request.text();
  const signature = (await headers()).get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 },
    );
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 },
    );
  }

  let event: Stripe.Event;

  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${message}` },
      { status: 400 },
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status === "paid") {
          await handleCheckoutCompleted(session);
        }
        break;
      }
      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await handlePaymentFailed(paymentIntent);
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error("Webhook handler error:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 },
    );
  }

  return NextResponse.json({ received: true });
}
