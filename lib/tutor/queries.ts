import "server-only";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/format";
import { sumByCurrency } from "./billing";
import type { StudentRow } from "./types";

// All queries run as the signed-in tutor (RLS applies). The explicit tutor_id filters are defence in depth.

export async function getTutorStudents(tutorId: string): Promise<StudentRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tutor_students")
    .select(
      "student_id,english_level,level_progress,billing_type,package_total,package_balance,subscription_until,pay_status,lesson_rate,currency,custom_meeting_url," +
        "student:profiles!student_id(full_name,email,status,telegram_chat_id,telegram_link_code)"
    )
    .eq("tutor_id", tutorId);
  if (error) throw new Error(error.message);
  return (data as unknown as StudentRow[])
    .filter((r) => r.student && r.student.status !== "archived")
    .sort((a, b) => (a.student!.full_name || "").localeCompare(b.student!.full_name || ""));
}

export async function getStudent360(tutorId: string, studentId: string): Promise<StudentRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tutor_students")
    .select(
      "student_id,english_level,level_progress,billing_type,package_total,package_balance,subscription_until,pay_status,lesson_rate,currency,custom_meeting_url," +
        "student:profiles!student_id(full_name,email,status,telegram_chat_id,telegram_link_code)"
    )
    .eq("tutor_id", tutorId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as StudentRow) ?? null;
}

export async function getTutorSettings(tutorId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("default_meeting_url,timezone").eq("id", tutorId).single();
  return { defaultMeetingUrl: (data?.default_meeting_url as string | null) ?? null, timezone: (data?.timezone as string) ?? "Europe/Kyiv" };
}

/** Money received this month, per currency (month boundary approximated at UTC midnight). */
export async function getMonthIncome(tutorId: string, tz: string) {
  const supabase = await createClient();
  const [y, m] = todayIn(tz).split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1)).toISOString();
  const { data } = await supabase
    .from("billing_ledger").select("amount,currency")
    .eq("tutor_id", tutorId).gt("amount", 0).gte("created_at", start);
  return sumByCurrency((data ?? []).map((r: { amount: number; currency: string }) => ({ amount: Number(r.amount), currency: r.currency })));
}

export type LessonRow = {
  id: string; kind: "individual" | "group"; start_time: string; end_time: string;
  status: "scheduled" | "completed" | "cancelled"; meeting_url: string | null; reschedule_status: "none" | "pending";
};

/** Individual lessons + lessons of the student's groups. */
export async function getStudentLessons(tutorId: string, studentId: string) {
  const supabase = await createClient();
  const { data: gm } = await supabase.from("group_members").select("group_id").eq("student_id", studentId);
  const groupIds = (gm ?? []).map((g: { group_id: string }) => g.group_id);
  const filter = groupIds.length ? `student_id.eq.${studentId},group_id.in.(${groupIds.join(",")})` : `student_id.eq.${studentId}`;
  const { data, error } = await supabase
    .from("lessons_with_url")
    .select("id,kind,start_time,end_time,status,meeting_url,reschedule_status")
    .eq("tutor_id", tutorId).or(filter).order("start_time", { ascending: false }).limit(80);
  if (error) throw new Error(error.message);
  const lessons = (data ?? []) as LessonRow[];
  const { data: att } = await supabase.from("attendance_records").select("lesson_id,status").eq("student_id", studentId);
  const attendance = new Map((att ?? []).map((a: { lesson_id: string; status: string }) => [a.lesson_id, a.status]));
  const now = Date.now();
  const next = lessons.filter((l) => l.status === "scheduled" && Date.parse(l.start_time) >= now)
    .sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time))[0] ?? null;
  const history = lessons.filter((l) => l.status !== "scheduled").slice(0, 10);
  return { next, history, attendance };
}

export type HomeworkRow = {
  id: string; status: "assigned" | "submitted" | "graded"; grade: number | null; teacher_feedback: string | null;
  submitted_at: string | null; graded_at: string | null; assignment: { title: string; due_at: string | null } | null;
};
export async function getStudentHomework(studentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("homework_submissions")
    .select("id,status,grade,teacher_feedback,submitted_at,graded_at,assignment:assignments(title,due_at)")
    .eq("student_id", studentId).order("created_at", { ascending: false }).limit(30);
  if (error) throw new Error(error.message);
  return data as unknown as HomeworkRow[];
}

export type AssignmentRow = {
  id: string; title: string; due_at: string | null; created_at: string;
  material: { title: string; kind: string } | null; template: { title: string } | null; group_id: string | null;
};
export async function getStudentAssignments(tutorId: string, studentId: string) {
  const supabase = await createClient();
  const { data: gm } = await supabase.from("group_members").select("group_id").eq("student_id", studentId);
  const groupIds = (gm ?? []).map((g: { group_id: string }) => g.group_id);
  const filter = groupIds.length ? `student_id.eq.${studentId},group_id.in.(${groupIds.join(",")})` : `student_id.eq.${studentId}`;
  const { data, error } = await supabase
    .from("assignments")
    .select("id,title,due_at,created_at,group_id,material:materials(title,kind),template:templates(title)")
    .eq("tutor_id", tutorId).or(filter).order("created_at", { ascending: false }).limit(30);
  if (error) throw new Error(error.message);
  return data as unknown as AssignmentRow[];
}

export type LedgerRow = { id: string; delta_lessons: number; amount: number; currency: string; description: string; created_at: string };
export async function getStudentLedger(tutorId: string, studentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("billing_ledger").select("id,delta_lessons,amount,currency,description,created_at")
    .eq("tutor_id", tutorId).eq("student_id", studentId).order("created_at", { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  return data as LedgerRow[];
}
