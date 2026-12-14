import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getTutorStudents, type LessonRow } from "./queries";
import type { GroupRow, MemberRow } from "./library-types";

export async function getGroups(tutorId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("groups")
    .select("id,name,level,schedule,timezone,custom_meeting_url,status,group_members(student_id)")
    .eq("tutor_id", tutorId).neq("status", "archived").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as GroupRow[];
}

export async function getGroupDetail(tutorId: string, groupId: string) {
  const supabase = await createClient();
  const { data: group, error } = await supabase
    .from("groups")
    .select("id,name,level,schedule,timezone,custom_meeting_url,status,group_members(student_id)")
    .eq("id", groupId).eq("tutor_id", tutorId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!group) return null;
  const { data: gm } = await supabase.from("group_members").select("student_id,member_status").eq("group_id", groupId);
  const students = await getTutorStudents(tutorId); // names + billing for every assigned student
  const byId = new Map(students.map((s) => [s.student_id, s]));
  const members = ((gm ?? []) as MemberRow[])
    .map((m) => ({ ...m, s: byId.get(m.student_id) ?? null }))
    .filter((m) => m.s)
    .sort((a, b) => (a.s!.student?.full_name ?? "").localeCompare(b.s!.student?.full_name ?? ""));
  return { group: group as unknown as GroupRow, members, students };
}

export async function getGroupLessons(tutorId: string, groupId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("lessons_with_url")
    .select("id,kind,start_time,end_time,status,meeting_url,reschedule_status")
    .eq("tutor_id", tutorId).eq("group_id", groupId).eq("status", "scheduled")
    .gte("start_time", new Date().toISOString()).order("start_time").limit(5);
  return (data ?? []) as LessonRow[];
}
