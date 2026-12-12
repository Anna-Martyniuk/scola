import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_PREFIXES, ROLE_HOME, ROLE_PREFIX, type UserRole } from "@/lib/auth/constants";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list: any[]) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  // Always validate with getUser() (not getSession()) when making auth decisions.
  const { data: { user } } = await supabase.auth.getUser();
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

  if (!user) {
    return isPublic ? response : redirectTo("/login");
  }

  // Signed-in users do not need the login page (unless it is showing an access error).
  if (pathname === "/login" && !searchParams.get("error")) return redirectTo("/");

  // Role-prefix guard: /admin, /tutor, /student
  const prefix = Object.keys(ROLE_PREFIX).find((p) => pathname === p || pathname.startsWith(p + "/"));
  if (prefix) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role,status")
      .eq("id", user.id)
      .maybeSingle();
    if (!profile || profile.status === "archived") return redirectTo("/login?error=no-access");
    const role = profile.role as UserRole;
    if (ROLE_PREFIX[prefix] !== role) return redirectTo(ROLE_HOME[role]);
  }

  return response;
}
