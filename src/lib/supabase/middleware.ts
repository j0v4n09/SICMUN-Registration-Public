import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function clearSupabaseAuthCookies(
  request: NextRequest,
  response: NextResponse,
) {
  for (const { name } of request.cookies.getAll()) {
    if (name.startsWith("sb-")) {
      response.cookies.set(name, "", {
        path: "/",
        maxAge: 0,
      });
      request.cookies.delete(name);
    }
  }
}

export function createClient(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[],
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  return { supabase, supabaseResponse, clearSupabaseAuthCookies };
}

export async function getMiddlewareUser(request: NextRequest) {
  const { supabase, supabaseResponse, clearSupabaseAuthCookies } =
    createClient(request);

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const refreshFailed =
    error?.code === "refresh_token_not_found" ||
    error?.message?.toLowerCase().includes("refresh token") === true;

  if (refreshFailed) {
    clearSupabaseAuthCookies(request, supabaseResponse);
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    return { user: null, supabase, supabaseResponse };
  }

  return { user, supabase, supabaseResponse };
}
