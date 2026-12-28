/**
 * Canonical public origin for redirects.
 * Prefer APP_URL on the VPS (runtime) so a bad NEXT_PUBLIC_ value baked at
 * build time cannot send users to localhost.
 */
export function getAppOrigin(): string {
  const configured = (
    process.env.APP_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000"
  )
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/$/, "");
  return configured;
}

export function appUrl(path = "/"): string {
  const origin = getAppOrigin();
  if (!path || path === "/") return origin;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}
