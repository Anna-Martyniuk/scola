import "server-only";
import { headers } from "next/headers";

/** Public base URL: NEXT_PUBLIC_SITE_URL, or the current request's host as a fallback. */
export async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}
