"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { normalizeMeetingUrl } from "@/lib/format";
import { UUID } from "@/lib/tutor/validate";
import type { ActionState } from "@/lib/tutor/types";

/** Pencil edit in the live room. Saves on this lesson, or (checkbox) on the student/group for all future lessons. */
export async function updateLessonMeeting(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile } = await requireRole("tutor");
  const id = String(fd.get("lesson_id") ?? "");
  if (!UUID.test(id)) return { error: "Invalid lesson." };
  const { value, error: urlError } = normalizeMeetingUrl(String(fd.get("url") ?? ""));
  if (urlError) return { error: urlError };

  const supabase = await createClient();
  const { data: l } = await supabase.from("lessons").select("student_id,group_id").eq("id", id).eq("tutor_id", profile.id).maybeSingle();
  if (!l) return { error: "Lesson not found." };

  if (fd.get("remember") === "on") {
    const res = l.group_id
      ? await supabase.from("groups").update({ custom_meeting_url: value }).eq("id", l.group_id).eq("tutor_id", profile.id).select("id")
      : await supabase.from("tutor_students").update({ custom_meeting_url: value }).eq("student_id", l.student_id).eq("tutor_id", profile.id).select("student_id");
    if (res.error || !res.data?.length) return { error: "Could not save the link." };
    await supabase.from("lessons").update({ meeting_url_override: null }).eq("id", id).eq("tutor_id", profile.id);
  } else {
    const { error } = await supabase.from("lessons").update({ meeting_url_override: value }).eq("id", id).eq("tutor_id", profile.id);
    if (error) return { error: "Could not save the link." };
  }
  revalidatePath(`/tutor/lesson/${id}`);
  revalidatePath("/student/schedule");
  return { ok: true };
}
