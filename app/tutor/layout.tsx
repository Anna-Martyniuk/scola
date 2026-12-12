import { requireRole } from "@/lib/auth/roles";
import { AppShell } from "@/components/layout/AppShell";

// Server-side guard (middleware also checks the URL prefix).
export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("tutor");
  return <AppShell profile={profile}>{children}</AppShell>;
}
