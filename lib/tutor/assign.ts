import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Due dates are stored as end-of-day UTC (simple and predictable). */
export const dueFromDate = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T23:59:00Z` : null);

/** Insert an assignment. A DB trigger fans it out to one homework_submissions row per recipient. */
export async function createAssignment(
  supabase: Supabase, tutorId: string,
  a: { studentId?: string; groupId?: string; templateId?: string; materialId?: string; title: string; instructions: string; due?: string | null }
) {
  const { data, error } = await supabase.from("assignments").insert({
    tutor_id: tutorId, student_id: a.studentId ?? null, group_id: a.groupId ?? null,
    template_id: a.templateId ?? null, material_id: a.materialId ?? null,
    title: a.title, instructions: a.instructions, due_at: a.due ?? null,
  }).select("id").single();
  if (error || !data) throw new Error(error?.message ?? "Could not create the assignment.");
  return data.id as string;
}

/**
 * "Launch in Live Lesson": attach the template copy to the target's current/next lesson
 * (started <2h ago or starting within 12h). If none exists, create an ad-hoc 60-minute lesson now.
 */
export async function launchInLesson(
  supabase: Supabase, tutorId: string, target: { studentId?: string; groupId?: string }, templateId: string
): Promise<{ id?: string; error?: string }> {
  const now = Date.now();
  let q = supabase.from("lessons").select("id").eq("tutor_id", tutorId).eq("status", "scheduled")
    .gte("start_time", new Date(now - 2 * 3600e3).toISOString()).lte("start_time", new Date(now + 12 * 3600e3).toISOString())
    .order("start_time").limit(1);
  q = target.groupId ? q.eq("group_id", target.groupId) : q.eq("student_id", target.studentId!);
  const { data } = await q;
  const existing = (data as { id: string }[] | null)?.[0]?.id;
  if (existing) {
    const { error } = await supabase.from("lessons").update({ template_id: templateId }).eq("id", existing);
    return error ? { error: "Could not attach the template to the lesson." } : { id: existing };
  }
  const { data: created, error } = await supabase.from("lessons").insert({
    tutor_id: tutorId, kind: target.groupId ? "group" : "individual",
    student_id: target.studentId ?? null, group_id: target.groupId ?? null,
    start_time: new Date(now).toISOString(), end_time: new Date(now + 3600e3).toISOString(), template_id: templateId,
  }).select("id").single();
  if (error) return { error: error.code === "23P01" ? "You already have a lesson scheduled at this time." : "Could not start a lesson." };
  return { id: created.id as string };
}
