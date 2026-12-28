import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "@/types";

function asUserRole(role: string | null | undefined): UserRole | null {
  if (role === "admin" || role === "sponsor" || role === "delegate") {
    return role;
  }
  return null;
}

/**
 * Read role with the caller's Supabase client (anon + user JWT).
 * Prefers SECURITY DEFINER RPC, then direct profiles select.
 */
export async function getProfileRoleFromSession(
  supabase: SupabaseClient,
  userId: string,
): Promise<UserRole | null> {
  const { data: rpcRole, error: rpcError } = await supabase.rpc(
    "current_user_role",
  );

  if (!rpcError && typeof rpcRole === "string") {
    const parsed = asUserRole(rpcRole);
    if (parsed) return parsed;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data?.role) {
    return null;
  }

  return asUserRole(data.role);
}

/**
 * Trusted role lookup via service role (bypasses RLS).
 * Falls back gracefully when the key is missing/misconfigured.
 */
export async function getProfileRole(userId: string): Promise<UserRole | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return null;
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data?.role) {
    return null;
  }

  return asUserRole(data.role);
}

/**
 * Session first, then service-role fallback.
 */
export async function resolveUserRole(
  supabase: SupabaseClient,
  userId: string,
): Promise<UserRole | null> {
  const fromSession = await getProfileRoleFromSession(supabase, userId);
  if (fromSession) return fromSession;
  return getProfileRole(userId);
}
