"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { isValidTimezone, normalizeMeetingUrl } from "@/lib/format";
import type { ActionState } from "@/lib/tutor/types";

// A tutor edits only their own profile (RLS: id = auth.uid(); the DB guard blocks role/email/status changes).
export async function updateTutorSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { profile } = await requireRole("tutor");
  const { value, error: urlError } = normalizeMeetingUrl(String(formData.get("default_meeting_url") ?? ""));
  if (urlError) return { error: urlError };
  const timezone = String(formData.get("timezone") ?? "");
  if (!isValidTimezone(timezone)) return { error: "Choose a valid timezone." };
  const full_name = String(formData.get("full_name") ?? "").trim();
  if (!full_name) return { error: "Enter your name." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles")
    .update({ default_meeting_url: value, timezone, full_name }).eq("id", profile.id).select("id");
  if (error || !data?.length) return { error: "Could not save your settings." };
  revalidatePath("/tutor", "layout");
  return { ok: true };
}
