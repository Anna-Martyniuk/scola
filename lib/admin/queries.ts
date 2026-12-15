import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays, dateKey, weekStart } from "@/lib/calendar";
import { sumByCurrency } from "@/lib/tutor/billing";

// Runs as the signed-in admin: RLS grants admins read access to everything below.

export async function getOverview() {
  const supabase = await createClient();
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString(); // UTC month boundary
  const eightWeeks = new Date(now.getTime() - 56 * 864e5).toISOString();
  const head = { count: "exact" as const, head: true };

  const [students, tutors, completed, upcoming, review, revenue, recent, tutorRows, ts] = await Promise.all([
    supabase.from("profiles").select("id", head).eq("role", "student").eq("status", "active"),
    supabase.from("profiles").select("id", head).eq("role", "tutor").neq("status", "archived"),
    supabase.from("lessons").select("id", head).eq("status", "completed").gte("start_time", monthStart),
    supabase.from("lessons").select("id", head).eq("status", "scheduled").gte("start_time", now.toISOString()).lt("start_time", new Date(now.getTime() + 7 * 864e5).toISOString()),
    supabase.from("homework_submissions").select("id", head).eq("status", "submitted"),
    supabase.from("billing_ledger").select("tutor_id,amount,currency").gt("amount", 0).gte("created_at", monthStart).limit(5000),
    supabase.from("lessons").select("tutor_id,start_time").eq("status", "completed").gte("start_time", eightWeeks).limit(5000),
    supabase.from("profiles").select("id,full_name,email").eq("role", "tutor").neq("status", "archived").order("full_name"),
    supabase.from("tutor_students").select("tutor_id,student_id"),
  ]);

  const rev = (revenue.data ?? []) as { tutor_id: string; amount: number; currency: string }[];
  const rec = (recent.data ?? []) as { tutor_id: string; start_time: string }[];
  const studs = (ts.data ?? []) as { tutor_id: string; student_id: string }[];

  // lessons completed per week, last 8 weeks (Mon-based, UTC)
  const thisWeek = weekStart(dateKey(now.toISOString(), "UTC"));
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(thisWeek, -7 * (7 - i)));
  const perWeek = weeks.map((w) => ({ week: w, count: rec.filter((l) => weekStart(dateKey(l.start_time, "UTC")) === w).length }));

  const perTutor = ((tutorRows.data ?? []) as { id: string; full_name: string; email: string }[]).map((t) => ({
    id: t.id, name: t.full_name || t.email,
    students: studs.filter((s) => s.tutor_id === t.id).length,
    completed: rec.filter((l) => l.tutor_id === t.id && l.start_time >= monthStart).length,
    revenue: sumByCurrency(rev.filter((r) => r.tutor_id === t.id)),
  }));
  return {
    activeStudents: students.count ?? 0, activeTutors: tutors.count ?? 0, completedThisMonth: completed.count ?? 0,
    upcomingWeek: upcoming.count ?? 0, awaitingReview: review.count ?? 0,
    revenue: sumByCurrency(rev), perWeek, perTutor,
  };
}

export type UserRow = { id: string; email: string; full_name: string; role: "admin" | "tutor" | "student"; status: "active" | "paused" | "archived"; created_at: string };
export type InviteRow = { id: string; token: string; email: string; full_name: string; role: string; expires_at: string; assigned_tutor_id: string | null };

export async function getUsers() {
  const supabase = await createClient();
  const [u, ts, inv] = await Promise.all([
    supabase.from("profiles").select("id,email,full_name,role,status,created_at").order("full_name"),
    supabase.from("tutor_students").select("student_id,tutor_id"),
    supabase.from("invites").select("id,token,email,full_name,role,expires_at,assigned_tutor_id").eq("used", false).order("created_at", { ascending: false }),
  ]);
  if (u.error) throw new Error(u.error.message);
  const users = (u.data ?? []) as UserRow[];
  const tutorOf = new Map(((ts.data ?? []) as { student_id: string; tutor_id: string }[]).map((r) => [r.student_id, r.tutor_id]));
  return {
    admins: users.filter((x) => x.role === "admin"), tutors: users.filter((x) => x.role === "tutor"), students: users.filter((x) => x.role === "student"),
    tutorOf, invites: (inv.data ?? []) as InviteRow[],
    studentCount: (tutorId: string) => [...tutorOf.values()].filter((t) => t === tutorId).length,
  };
}
