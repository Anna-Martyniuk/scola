import { requireRole } from "@/lib/auth/roles";
import { AppShell } from "@/components/layout/AppShell";

// Server-side guard (middleware also checks the URL prefix).
export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("student");
  return <AppShell profile={profile}>{children}</AppShell>;
}
