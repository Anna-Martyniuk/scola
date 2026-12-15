import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROLE_HOME, type UserRole } from "./constants";

export type SessionProfile = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: "active" | "paused" | "archived";
  timezone: string;
};

/** Current auth user + profile (null profile = missing or archived). Cached per request. */
export const getSessionProfile = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser(); // validated against Supabase Auth
  if (!user) return { user: null, profile: null as SessionProfile | null };
  const { data } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,status,timezone")
    .eq("id", user.id)
    .maybeSingle();
  const profile = data && data.status !== "archived" ? (data as SessionProfile) : null;
  return { user, profile };
});

/** Use at the top of every role layout/page. Redirects instead of rendering for the wrong role. */
export async function requireRole(allowed: UserRole | UserRole[]) {
  const { user, profile } = await getSessionProfile();
  // "?error=session" keeps the middleware from bouncing a stale cookie back here (no redirect loop)
  if (!user) redirect("/login?error=session");
  if (!profile) redirect("/login?error=no-access");
  const list = Array.isArray(allowed) ? allowed : [allowed];
  if (!list.includes(profile.role)) redirect(ROLE_HOME[profile.role]);
  return { user, profile };
}

export { ROLE_HOME };
export type { UserRole };
