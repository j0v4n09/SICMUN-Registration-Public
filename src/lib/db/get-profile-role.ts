import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { UserRole } from "@/types";

function asUserRole(role: string | null | undefined): UserRole | null {
  if (role === "admin" || role === "sponsor" || role === "delegate") {
    return role;
  }
  return null;
}

/**
 * Trusted role lookup via DATABASE_URL (bypasses Supabase API grants/RLS).
 * Use from Server Components / Server Actions / Node runtimes — not Edge middleware.
 */
export async function getProfileRoleFromDatabase(
  userId: string,
): Promise<UserRole | null> {
  try {
    const db = getDb();
    const [profile] = await db
      .select({ role: schema.profiles.role })
      .from(schema.profiles)
      .where(eq(schema.profiles.id, userId))
      .limit(1);

    return asUserRole(profile?.role);
  } catch {
    return null;
  }
}
