import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_PREFIXES } from "@/lib/auth/constants";

/**
 * Fast, OPTIMISTIC gate that runs on every navigation:
 *  - getSession() reads the session cookie locally (and refreshes it when it has expired). It makes no call to
 *    Supabase Auth and no database query, so tab switches are not slowed down.
 *  - It does NOT prove the session is genuine, so it is never the only protection. The real checks are
 *    requireRole() (getUser(), validated by Supabase Auth, plus the profile role) in every role layout, page and
 *    server action, and Row-Level Security in the database.
 *  - Role/prefix mismatches (e.g. a student opening /tutor) are redirected by those layouts, not here.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data: { session } } = await supabase.auth.getSession(); // only its presence is used, never session.user
  const signedIn = !!session;
  const { pathname, searchParams } = request.nextUrl;

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    const [p, q] = path.split("?");
    url.pathname = p;
    url.search = q ? `?${q}` : "";
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c)); // keep refreshed session cookies
    return res;
  };

  const isPublic = PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!signedIn) return isPublic ? response : redirectTo("/login");

  // Signed-in users do not need the login page (unless it is showing a message such as "session ended").
  if (pathname === "/login" && !searchParams.get("error")) return redirectTo("/");

  return response;
}
