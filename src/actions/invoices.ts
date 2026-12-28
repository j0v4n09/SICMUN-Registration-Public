"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import type { ActionResult } from "@/lib/action-result";
import {
  loadPaymentInvoiceModel,
} from "@/lib/emails/load-payment-invoice";
import type { PaymentInvoiceModel } from "@/lib/emails/invoice-data";
import { sendPaymentInvoiceEmail } from "@/lib/emails/send-payment-invoice";
import { getCurrentUser } from "@/lib/supabase/server";

async function canAccessPayment(paymentId: string, userId: string) {
  const db = getDb();
  const [profile] = await db
    .select({ role: schema.profiles.role })
    .from(schema.profiles)
    .where(eq(schema.profiles.id, userId))
    .limit(1);

  if (profile?.role === "admin") return true;

  const [payment] = await db
    .select({
      id: schema.payments.id,
      schoolId: schema.payments.schoolId,
      delegateId: schema.payments.delegateId,
    })
    .from(schema.payments)
    .where(eq(schema.payments.id, paymentId))
    .limit(1);

  if (!payment) return false;

  if (payment.delegateId) {
    const [delegate] = await db
      .select({ profileId: schema.delegates.profileId })
      .from(schema.delegates)
      .where(eq(schema.delegates.id, payment.delegateId))
      .limit(1);
    if (delegate?.profileId === userId) return true;
  }

  if (payment.schoolId) {
    const [school] = await db
      .select({ sponsorId: schema.schools.sponsorId })
      .from(schema.schools)
      .where(eq(schema.schools.id, payment.schoolId))
      .limit(1);
    if (school?.sponsorId === userId) return true;
  }

  return false;
}

export async function getPaymentInvoice(
  paymentId: string,
): Promise<ActionResult<PaymentInvoiceModel>> {
  try {
    const { user } = await getCurrentUser();
    if (!user) {
      return { success: false, error: "You must be signed in" };
    }
    if (!z.string().uuid().safeParse(paymentId).success) {
      return { success: false, error: "Invalid invoice id" };
    }
    const allowed = await canAccessPayment(paymentId, user.id);
    if (!allowed) {
      return { success: false, error: "Invoice not found" };
    }
    const invoice = await loadPaymentInvoiceModel(paymentId);
    return { success: true, data: invoice };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load invoice",
    };
  }
}

export async function resendPaymentInvoiceEmail(
  paymentId: string,
): Promise<ActionResult<{ sent: true }>> {
  try {
    const { user } = await getCurrentUser();
    if (!user) {
      return { success: false, error: "You must be signed in" };
    }

    const db = getDb();
    const [profile] = await db
      .select({ role: schema.profiles.role })
      .from(schema.profiles)
      .where(eq(schema.profiles.id, user.id))
      .limit(1);

    if (profile?.role !== "admin") {
      return { success: false, error: "Admin access required" };
    }

    if (!z.string().uuid().safeParse(paymentId).success) {
      return { success: false, error: "Invalid payment id" };
    }

    const [payment] = await db
      .select({
        id: schema.payments.id,
        status: schema.payments.status,
        metadata: schema.payments.metadata,
      })
      .from(schema.payments)
      .where(eq(schema.payments.id, paymentId))
      .limit(1);

    if (!payment) {
      return { success: false, error: "Payment not found" };
    }

    const variant =
      payment.status === "paid"
        ? ("paid" as const)
        : ("pending_check" as const);

    await sendPaymentInvoiceEmail({
      paymentId: payment.id,
      variant,
    });

    return { success: true, data: { sent: true } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to resend invoice email",
    };
  }
}
