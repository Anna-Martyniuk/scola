"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { AUDIO_EXT, UUID } from "@/lib/tutor/validate";
import type { ActionState } from "@/lib/tutor/types";

type Sub = { id: string; student_id: string; status: string; assignment: { tutor_id: string } | null };

async function tutor() {
  const { profile } = await requireRole("tutor");
  return { profile, supabase: await createClient() };
}
/** The submission must belong to one of THIS tutor's assignments (RLS enforces it too). */
async function own(supabase: Awaited<ReturnType<typeof createClient>>, tutorId: string, id: string) {
  if (!UUID.test(id)) return null;
  const { data } = await supabase.from("homework_submissions").select("id,student_id,status,assignment:assignments(tutor_id)").eq("id", id).maybeSingle();
  const s = data as unknown as Sub | null;
  return s && s.assignment?.tutor_id === tutorId ? s : null;
}
const refresh = (id?: string) => {
  revalidatePath("/tutor", "layout"); // sidebar badge
  revalidatePath("/tutor/homework");
  if (id) revalidatePath(`/tutor/homework/${id}`);
  revalidatePath("/student/homework");
};

/** Approve & Send Feedback: grade + text + optional voice note -> status "graded" (student sees it at once). */
export async function gradeSubmission(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const sub = await own(supabase, profile.id, String(fd.get("submission_id") ?? ""));
  if (!sub) return { error: "Submission not found." };
  if (sub.status === "assigned") return { error: "The student has not submitted this yet." };
  const grade = Number(fd.get("grade"));
  if (!Number.isFinite(grade) || grade < 1 || grade > 10) return { error: "Enter a grade from 1 to 10." };
  const patch: Record<string, unknown> = {
    status: "graded", grade: Math.round(grade * 2) / 2, teacher_feedback: String(fd.get("feedback") ?? "").trim().slice(0, 2000) || null,
  };
  const voice = String(fd.get("voice_path") ?? "");
  if (voice) {
    const ext = voice.split(".").pop()?.toLowerCase() ?? "";
    if (!voice.startsWith(`${sub.student_id}/`) || voice.includes("..") || ![...AUDIO_EXT, "mp4"].includes(ext)) return { error: "Invalid voice note." };
    patch.voice_note_url = voice; // storage path in the private "voice-notes" bucket
  }
  const { data, error } = await supabase.from("homework_submissions").update(patch).eq("id", sub.id).select("id");
  if (error || !data?.length) return { error: "Could not save the grade." };
  refresh(sub.id);
  redirect("/tutor/homework");
}

export async function addMistake(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const sub = await own(supabase, profile.id, String(fd.get("submission_id") ?? ""));
  if (!sub) return { error: "Submission not found." };
  const wrong = String(fd.get("wrong") ?? "").trim().slice(0, 200), right = String(fd.get("right") ?? "").trim().slice(0, 200);
  if (!wrong || !right) return { error: "Enter both the mistake and the correction." };
  const { error } = await supabase.from("mistake_basket").insert({
    student_id: sub.student_id, tutor_id: profile.id, submission_id: sub.id, wrong_text: wrong, right_text: right,
    note: String(fd.get("note") ?? "").trim().slice(0, 300) || null,
  });
  if (error) return { error: "Could not add it to the Mistake Basket." };
  refresh(sub.id);
  return { ok: true };
}

export async function removeMistake(fd: FormData) {
  const { profile, supabase } = await tutor();
  const id = String(fd.get("id") ?? ""), sid = String(fd.get("submission_id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid mistake.");
  const { error } = await supabase.from("mistake_basket").delete().eq("id", id).eq("tutor_id", profile.id);
  if (error) throw new Error(error.message);
  refresh(UUID.test(sid) ? sid : undefined);
}
