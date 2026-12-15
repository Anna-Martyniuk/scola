"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { newLinkCode } from "@/lib/telegram";
import type { ActionState } from "@/lib/tutor/types";

const KEYS = ["lesson_1h", "reschedule", "homework", "low_balance"] as const;

export async function updateTelegramPrefs(prefs: Record<string, boolean>): Promise<ActionState> {
  const { profile } = await requireRole(["tutor", "student"]);
  const clean = Object.fromEntries(KEYS.map((k) => [k, prefs?.[k] !== false]));
  const supabase = await createClient(); // own row: allowed by RLS; the DB guard only protects chat id / link code
  const { error } = await supabase.from("profiles").update({ telegram_prefs: clean }).eq("id", profile.id);
  if (error) return { error: "Could not save your preferences." };
  return { ok: true };
}

/** The chat id is guarded in the database, so the (already authenticated) user's unlink goes through the service role. */
export async function disconnectTelegram() {
  const { profile } = await requireRole(["tutor", "student"]);
  const { error } = await createAdminClient().from("profiles").update({ telegram_chat_id: null, telegram_link_code: newLinkCode() }).eq("id", profile.id);
  if (error) throw new Error("Could not disconnect Telegram.");
  revalidatePath("/", "layout");
}
