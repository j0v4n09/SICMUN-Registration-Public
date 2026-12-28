import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/supabase/server";

function isNextRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

/**
 * Server-side admin gate using DATABASE_URL (not Supabase API grants).
 * Middleware alone cannot be trusted while API roles lack SELECT on profiles.
 */
export async function requireAdminPage() {
  const { user } = await getCurrentUser();

  if (!user) {
    redirect("/login?redirect=/dashboard/admin");
  }

  try {
    const db = getDb();
    const [profile] = await db
      .select({ role: schema.profiles.role })
      .from(schema.profiles)
      .where(eq(schema.profiles.id, user.id))
      .limit(1);

    if (profile?.role !== "admin") {
      redirect("/dashboard/delegate");
    }

    return user;
  } catch (error) {
    if (isNextRedirect(error)) {
      throw error;
    }

    console.error("[requireAdminPage] failed:", error);
    throw new Error(
      "Admin pages cannot reach the database. On the VPS verify DATABASE_URL (Supabase transaction pooler on port 6543), APP_URL, and that migration 010 ran.",
    );
  }
}
