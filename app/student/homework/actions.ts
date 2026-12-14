"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/tutor/validate";
import type { ActionState } from "@/lib/tutor/types";

const EXT = ["pdf", "png", "jpg", "jpeg", "webp", "doc", "docx", "txt", "mp3", "m4a", "wav", "ogg", "webm"];

/**
 * Files were already uploaded by the browser into homework/<student_id>/<submission_id>/… (Storage RLS).
 * Here we record the answer. The DB trigger only lets a student set answer, files and "submitted" until graded.
 */
export async function submitHomework(input: { submissionId: string; answer: string; files: string[] }): Promise<ActionState> {
  const { profile } = await requireRole("student");
  const supabase = await createClient();
  if (!UUID.test(input.submissionId)) return { error: "Invalid homework." };
  const answer = String(input.answer ?? "").trim().slice(0, 10000);
  const files = (input.files ?? []).slice(0, 4);
  const prefix = `${profile.id}/${input.submissionId}/`;
  if (!files.every((f) => typeof f === "string" && f.startsWith(prefix) && !f.includes("..") && EXT.includes(f.split(".").pop()?.toLowerCase() ?? ""))) {
    return { error: "One of the files is not allowed." };
  }
  if (!answer && files.length === 0) return { error: "Write an answer or attach a file." };

  const { data, error } = await supabase.from("homework_submissions")
    .update({ answer_text: answer, file_urls: files, status: "submitted" })
    .eq("id", input.submissionId).eq("student_id", profile.id).in("status", ["assigned", "submitted"]).select("id");
  if (error || !data?.length) return { error: "This homework can no longer be changed." };
  revalidatePath("/student", "layout");
  revalidatePath("/tutor", "layout");
  revalidatePath("/tutor/homework");
  return { ok: true };
}
