import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { isValidDate, isValidTime, zonedToUtc } from "@/lib/calendar";
import { UUID } from "@/lib/tutor/validate";
import type { ActionState } from "@/lib/tutor/types";

type Sb = Awaited<ReturnType<typeof createClient>>;

export const friendly = (e: { code?: string; message: string }) =>
  e.code === "23P01" || /exclusion/i.test(e.message) ? "That time overlaps another lesson." : e.message;

/**
 * Shared by tutor and student: both sides can propose a new time.
 * mode "request" -> request_reschedule(); mode "counter" -> respond_reschedule(..., 'counter').
 * The SQL functions enforce who may do what; this only validates input and converts local time -> UTC.
 */
export async function proposeReschedule(sb: Sb, fd: FormData, tz: string, mode: "request" | "counter"): Promise<ActionState> {
  const id = String(fd.get("lesson_id") ?? "");
  const date = String(fd.get("date") ?? ""), time = String(fd.get("time") ?? "");
  const note = String(fd.get("note") ?? "").trim().slice(0, 500) || null;
  const scope = fd.get("scope") === "future" ? "future" : "this";
  if (!UUID.test(id)) return { error: "Invalid lesson." };
  if (!isValidDate(date) || !isValidTime(time)) return { error: "Pick a date and a time." };

  const { data: l } = await sb.from("lessons").select("start_time,end_time").eq("id", id).maybeSingle();
  if (!l) return { error: "Lesson not found." };
  const start = zonedToUtc(date, time, tz);
  if (start.getTime() < Date.now()) return { error: "Pick a time in the future." };
  const end = new Date(start.getTime() + (Date.parse(l.end_time) - Date.parse(l.start_time)));

  const { error } = mode === "request"
    ? await sb.rpc("request_reschedule", { p_lesson: id, p_start: start.toISOString(), p_end: end.toISOString(), p_note: note, p_scope: scope })
    : await sb.rpc("respond_reschedule", { p_lesson: id, p_action: "counter", p_start: start.toISOString(), p_end: end.toISOString(), p_note: note });
  return error ? { error: friendly(error) } : { ok: true };
}

export async function respondReschedule(sb: Sb, fd: FormData, action: "accept" | "decline"): Promise<ActionState> {
  const id = String(fd.get("lesson_id") ?? "");
  if (!UUID.test(id)) return { error: "Invalid lesson." };
  const { error } = await sb.rpc("respond_reschedule", { p_lesson: id, p_action: action });
  return error ? { error: friendly(error) } : { ok: true };
}
