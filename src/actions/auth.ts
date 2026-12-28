"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getDb, schema } from "@/db";
import { resolveUserRole } from "@/lib/supabase/get-profile-role";
import { getProfileRoleFromDatabase } from "@/lib/db/get-profile-role";
import { appUrl } from "@/lib/app-url";
import type { ActionResult } from "@/lib/action-result";
import { ROUTES } from "@/types";

const signUpSchema = z
  .object({
    email: z.string().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain an uppercase letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirmPassword: z.string().min(1, "Confirm your password"),
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const signInSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type AuthActionState = {
  error?: string;
  success?: string;
};

const TRY_AGAIN_LATER =
  "Something went wrong. Please wait a little while and try again.";

/** Map provider errors to copy a registrant can act on. Setup details stay in the server log. */
function formatAuthError(error: AuthError): string {
  const raw = (error.message ?? "").trim();
  const code = (error.code ?? "").toLowerCase();
  const status = error.status;

  console.error("auth error:", {
    message: raw,
    code: error.code,
    status,
  });

  if (
    code === "over_email_send_rate_limit" ||
    /rate.?limit|email rate exceeded|smtp|send email hook|resend/i.test(raw)
  ) {
    return TRY_AGAIN_LATER;
  }

  if (
    code === "user_already_exists" ||
    /already co-registered|already registered|already been registered/i.test(
      raw,
    )
  ) {
    return "An account with this email already exists. Sign in instead.";
  }

  if (
    code === "email_not_confirmed" ||
    /email not confirmed/i.test(raw)
  ) {
    return "Confirm your email before signing in. Check your inbox for the verification link.";
  }

  if (
    code === "invalid_credentials" ||
    /invalid login credentials/i.test(raw)
  ) {
    return "Incorrect email or password.";
  }

  if (status === 429 || /request rate limit/i.test(raw)) {
    return "Too many attempts. Please wait a minute and try again.";
  }

  // Hook/SMTP failures often surface as literal "{}" or empty JSON blobs
  if (
    !raw ||
    raw === "{}" ||
    raw === "null" ||
    raw === "[object Object]" ||
    /^\{[\s]*\}$/.test(raw)
  ) {
    return TRY_AGAIN_LATER;
  }

  return raw;
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { email, password, firstName, lastName } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        first_name: firstName,
        last_name: lastName,
      },
      emailRedirectTo: appUrl("/auth/callback"),
    },
  });

  if (error) {
    return { error: formatAuthError(error) };
  }

  redirect(ROUTES.verifyEmail);
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { email, password } = parsed.data;
  const supabase = await createClient();

  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: formatAuthError(error) };
  }

  const redirectTo = formData.get("redirect");
  const safeRedirect =
    typeof redirectTo === "string" &&
    redirectTo.startsWith("/") &&
    !redirectTo.startsWith("//")
      ? redirectTo
      : null;

  revalidatePath("/", "layout");

  if (safeRedirect) {
    redirect(safeRedirect);
  }

  const userId = authData.user?.id;
  if (userId) {
    const role =
      (await getProfileRoleFromDatabase(userId)) ??
      (await resolveUserRole(supabase, userId));
    if (role === "sponsor") {
      redirect(ROUTES.dashboard.sponsor);
    }
    if (role === "admin") {
      redirect(ROUTES.dashboard.admin);
    }
  }
  redirect(ROUTES.register.hub);
}

/** Move an unpaid independent account onto the school-sponsor path. */
export async function switchToSponsorAccount(): Promise<
  ActionResult<{ switched: true }>
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be signed in" };
  }

  const role = await getProfileRoleFromDatabase(user.id);
  if (role === "admin") {
    return { success: false, error: "Admin accounts cannot switch roles" };
  }
  if (role === "sponsor") {
    return { success: true, data: { switched: true } };
  }

  const db = getDb();
  const [delegate] = await db
    .select({
      id: schema.delegates.id,
      registrationStatus: schema.delegates.registrationStatus,
      registrationType: schema.delegates.registrationType,
    })
    .from(schema.delegates)
    .where(eq(schema.delegates.profileId, user.id))
    .limit(1);

  if (delegate && delegate.registrationType !== "independent") {
    return {
      success: false,
      error:
        "This account is already tied to a school delegation. Contact SICMUN staff to change it.",
    };
  }

  if (delegate?.registrationStatus === "active") {
    return {
      success: false,
      error:
        "This independent registration is already confirmed. Contact SICMUN staff to move it to a school.",
    };
  }

  if (delegate) {
    const [paid] = await db
      .select({ id: schema.payments.id })
      .from(schema.payments)
      .where(
        and(
          eq(schema.payments.delegateId, delegate.id),
          eq(schema.payments.status, "paid"),
        ),
      )
      .limit(1);

    if (paid) {
      return {
        success: false,
        error:
          "This account already has a paid registration. Contact SICMUN staff to switch it.",
      };
    }

    await db
      .update(schema.payments)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(schema.payments.delegateId, delegate.id),
          eq(schema.payments.status, "pending"),
        ),
      );

    await db
      .delete(schema.delegates)
      .where(eq(schema.delegates.id, delegate.id));
  }

  await db
    .update(schema.profiles)
    .set({ role: "sponsor", updatedAt: new Date() })
    .where(eq(schema.profiles.id, user.id));

  revalidatePath("/dashboard/delegate");
  revalidatePath("/dashboard/sponsor");
  revalidatePath("/register");

  return { success: true, data: { switched: true } };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect(ROUTES.home);
}

export async function getCurrentUserProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return profile;
}
