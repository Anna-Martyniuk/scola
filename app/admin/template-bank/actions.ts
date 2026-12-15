"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { UUID } from "@/lib/tutor/validate";

/** Publish / unpublish. The DB lets only admins flip this flag and publishing also shares the template's materials. */
export async function setTemplateShared(fd: FormData) {
  await requireRole("admin");
  const id = String(fd.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid template.");
  const shared = fd.get("shared") === "true";
  const supabase = await createClient();
  const { data, error } = await supabase.from("templates").update({ shared_in_school_bank: shared }).eq("id", id).is("parent_template_id", null).select("id");
  if (error || !data?.length) throw new Error("Could not update the template.");
  revalidatePath("/admin/template-bank");
  revalidatePath("/tutor/templates");
}
