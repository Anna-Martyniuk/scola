import { redirect } from "next/navigation";
import { ROLE_HOME, getSessionProfile } from "@/lib/auth/roles";

// "/" only routes: signed-out -> /login, signed-in -> the user's role home.
export default async function Home() {
  const { user, profile } = await getSessionProfile();
  if (!user) redirect("/login?error=session");
  if (!profile) redirect("/login?error=no-access");
  redirect(ROLE_HOME[profile.role]);
}
