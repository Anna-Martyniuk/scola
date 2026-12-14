"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/tutor/validate";

/** Students may only flip `mastered` (DB trigger guard_mistake_update enforces it). */
export async function setMastered(id: string, mastered: boolean) {
  const { profile } = await requireRole("student");
  if (!UUID.test(id)) throw new Error("Invalid card.");
  const supabase = await createClient();
  const { error } = await supabase.from("mistake_basket").update({ mastered }).eq("id", id).eq("student_id", profile.id);
  if (error) throw new Error(error.message);
  revalidatePath("/student/mistakes");
  revalidatePath("/student/progress");
}
