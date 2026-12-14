import "server-only";
import { createClient } from "@/lib/supabase/server";
import { LESSON_COLS, toCalLesson, type CalLesson, type LessonDbRow } from "@/lib/calendar";
import { getGroups } from "./groups";
import { getTargets } from "./library";

/** Lessons in [from, to) plus every pending reschedule request, as view-models in the tutor's timezone. */
export async function getTutorCalendar(tutorId: string, tz: string, from: Date, to: Date) {
  const supabase = await createClient();
  const [inRange, pending, targets, groups] = await Promise.all([
    supabase.from("lessons_with_url").select(LESSON_COLS).eq("tutor_id", tutorId)
      .gte("start_time", from.toISOString()).lt("start_time", to.toISOString()).order("start_time"),
    supabase.from("lessons_with_url").select(LESSON_COLS).eq("tutor_id", tutorId).eq("status", "scheduled")
      .eq("reschedule_status", "pending").order("start_time").limit(30),
    getTargets(tutorId), getGroups(tutorId),
  ]);
  if (inRange.error) throw new Error(inRange.error.message);

  const students = new Map(targets.students.map((s) => [s.id, s.name]));
  const groupMap = new Map(groups.map((g) => [g.id, g]));
  const build = (r: LessonDbRow): CalLesson => {
    if (r.kind === "group") {
      const g = groupMap.get(r.group_id ?? "");
      return toCalLesson(r, {
        tz, selfId: tutorId, title: g?.name ?? "Group",
        members: (g?.group_members ?? []).map((m) => ({ id: m.student_id, name: students.get(m.student_id) ?? "Student" })),
      });
    }
    const id = r.student_id ?? "";
    return toCalLesson(r, { tz, selfId: tutorId, title: students.get(id) ?? "Student", members: [{ id, name: students.get(id) ?? "Student" }] });
  };
  return {
    lessons: ((inRange.data ?? []) as LessonDbRow[]).map(build),
    pending: ((pending.data ?? []) as LessonDbRow[]).map(build),
    targets, groups,
  };
}
