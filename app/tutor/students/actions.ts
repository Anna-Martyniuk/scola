"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { normalizeMeetingUrl } from "@/lib/format";
import { CURRENCIES, LEVELS, type ActionState } from "@/lib/tutor/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every action re-checks the role and student id; RLS + DB triggers are the final guard.
async function start(formData: FormData) {
  await requireRole("tutor");
  const id = String(formData.get("student_id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid student.");
  return { id, supabase: await createClient() };
}
function refresh(id: string) {
  revalidatePath("/tutor/students");
  revalidatePath(`/tutor/students/${id}`);
  revalidatePath("/tutor/groups", "layout"); // group pages show member billing too
}
const touched = (rows: unknown[] | null) => Array.isArray(rows) && rows.length > 0;

/** 1-click Mark Paid -> SQL mark_paid() refills package / marks paid / extends subscription + writes the ledger. */
export async function markPaid(formData: FormData) {
  const { id, supabase } = await start(formData);
  const { error } = await supabase.rpc("mark_paid", { p_student: id });
  if (error) throw new Error(error.message);
  refresh(id);
}

export async function setStatus(formData: FormData) {
  const { id, supabase } = await start(formData);
  const status = String(formData.get("status"));
  if (status !== "active" && status !== "paused") throw new Error("Invalid status.");
  const { error } = await supabase.rpc("set_student_status", { p_student: id, p_status: status });
  if (error) throw new Error(error.message);
  refresh(id);
}

export async function setLevel(formData: FormData) {
  const { id, supabase } = await start(formData);
  const level = String(formData.get("level"));
  if (!(LEVELS as readonly string[]).includes(level)) throw new Error("Invalid level.");
  const patch: { english_level: string; level_progress?: number } = { english_level: level };
  if (formData.get("reset")) patch.level_progress = 0;
  const { data, error } = await supabase.from("tutor_students").update(patch).eq("student_id", id).select("student_id");
  if (error || !touched(data)) throw new Error(error?.message ?? "Student not found.");
  refresh(id);
}

export async function setProgress(formData: FormData) {
  const { id, supabase } = await start(formData);
  const pct = Math.round(Number(formData.get("pct")));
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) throw new Error("Progress must be 0–100.");
  const { data, error } = await supabase.from("tutor_students").update({ level_progress: pct }).eq("student_id", id).select("student_id");
  if (error || !touched(data)) throw new Error(error?.message ?? "Student not found.");
  refresh(id);
}

/** Changes the price of FUTURE lessons only; past ledger rows are never rewritten. */
export async function updateRate(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { id, supabase } = await start(formData);
  const rate = Number(formData.get("rate"));
  const currency = String(formData.get("currency"));
  if (!Number.isFinite(rate) || rate < 0 || rate > 1_000_000) return { error: "Enter a valid price." };
  if (!(CURRENCIES as readonly string[]).includes(currency)) return { error: "Choose a currency." };
  const { data, error } = await supabase.from("tutor_students")
    .update({ lesson_rate: Math.round(rate * 100) / 100, currency }).eq("student_id", id).select("student_id");
  if (error || !touched(data)) return { error: "Could not save the price." };
  refresh(id);
  return { ok: true };
}

/** Per-student meeting URL override. Empty value or "reset" falls back to the tutor's default link. */
export async function updateMeetingUrl(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { id, supabase } = await start(formData);
  const reset = formData.get("reset") !== null;
  const { value, error: urlError } = normalizeMeetingUrl(reset ? "" : String(formData.get("url") ?? ""));
  if (urlError) return { error: urlError };
  const { data, error } = await supabase.from("tutor_students").update({ custom_meeting_url: value }).eq("student_id", id).select("student_id");
  if (error || !touched(data)) return { error: "Could not save the link." };
  refresh(id);
  return { ok: true };
}

/** Switch billing model / edit balance. Manual package-balance changes are audited in the ledger. */
export async function updateBilling(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { id, supabase } = await start(formData);
  const type = String(formData.get("billing_type"));
  const { data: cur } = await supabase.from("tutor_students")
    .select("tutor_id,package_balance,lesson_rate,currency").eq("student_id", id).maybeSingle();
  if (!cur) return { error: "Student not found." };

  const patch: Record<string, unknown> = { billing_type: type };
  let delta = 0;
  if (type === "package") {
    const total = Math.round(Number(formData.get("package_total")));
    const balance = Math.round(Number(formData.get("package_balance")));
    if (![total, balance].every((n) => Number.isInteger(n) && n >= 0 && n <= 500)) return { error: "Enter whole numbers for lessons." };
    patch.package_total = total; patch.package_balance = balance; delta = balance - cur.package_balance;
  } else if (type === "per_lesson") {
    const pay = String(formData.get("pay_status"));
    if (!["paid", "awaiting", "overdue"].includes(pay)) return { error: "Choose a payment status." };
    patch.pay_status = pay;
  } else if (type === "subscription") {
    const until = String(formData.get("subscription_until") ?? "");
    if (until && !/^\d{4}-\d{2}-\d{2}$/.test(until)) return { error: "Enter a valid date." };
    patch.subscription_until = until || null;
  } else return { error: "Invalid billing type." };

  const { data, error } = await supabase.from("tutor_students").update(patch).eq("student_id", id).select("student_id");
  if (error || !touched(data)) return { error: "Could not save billing." };
  if (delta !== 0) {
    await supabase.from("billing_ledger").insert({
      student_id: id, tutor_id: cur.tutor_id, delta_lessons: delta, amount: 0, currency: cur.currency,
      description: "Manual balance adjustment",
    });
  }
  refresh(id);
  return { ok: true };
}
