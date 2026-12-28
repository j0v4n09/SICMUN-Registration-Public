import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[],
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — middleware handles session refresh.
          }
        },
      },
    },
  );
}

/**
 * Safe auth lookup that treats expired/missing refresh tokens as signed out.
 *
 * Wrapped in `cache()` so a request that touches auth from the page and from
 * several server actions only hits the Supabase Auth API once. Without this,
 * pages like the sponsor dashboard issue enough calls to trip the auth rate
 * limit ("Request rate limit reached").
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (
    error?.code === "refresh_token_not_found" ||
    error?.message?.toLowerCase().includes("refresh token")
  ) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    return { supabase, user: null };
  }

  return { supabase, user };
});

/** Throws when signed out. Shares the cached lookup above. */
export async function requireCurrentUser() {
  const { user } = await getCurrentUser();

  if (!user?.email) {
    throw new Error("You must be signed in to continue");
  }

  return user;
}
