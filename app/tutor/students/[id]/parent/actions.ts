"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/tutor/validate";

// parent_links RLS: only the student's own tutor (or an admin) can create / revoke links.
export async function createParentLink(fd: FormData) {
  const { profile } = await requireRole("tutor");
  const student = String(fd.get("student_id") ?? "");
  if (!UUID.test(student)) throw new Error("Invalid student.");
  const supabase = await createClient();
  const { error } = await supabase.from("parent_links").insert({ student_id: student, created_by: profile.id });
  if (error) throw new Error("Could not create the link.");
  revalidatePath(`/tutor/students/${student}/parent`);
}

export async function revokeParentLink(fd: FormData) {
  await requireRole("tutor");
  const id = String(fd.get("id") ?? ""), student = String(fd.get("student_id") ?? "");
  if (!UUID.test(id) || !UUID.test(student)) throw new Error("Invalid link.");
  const supabase = await createClient();
  const { error } = await supabase.from("parent_links").update({ revoked: true }).eq("id", id).eq("student_id", student);
  if (error) throw new Error("Could not turn the link off.");
  revalidatePath(`/tutor/students/${student}/parent`);
}
