"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { addDays, isValidDate, isValidTime, weekdayOf, zonedToUtc } from "@/lib/calendar";
import { friendly, proposeReschedule, respondReschedule } from "@/lib/reschedule";
import { UUID, parseTarget, type ScheduleSlot } from "@/lib/tutor/validate";
import type { ActionState } from "@/lib/tutor/types";

async function tutor() {
  const { profile } = await requireRole("tutor");
  return { profile, supabase: await createClient() };
}
const refresh = () => {
  revalidatePath("/tutor/calendar");
  revalidatePath("/tutor/students");
  revalidatePath("/student/schedule");
};
const lessonId = (fd: FormData) => {
  const id = String(fd.get("lesson_id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid lesson.");
  return id;
};

/** One lesson, a weekly series (shared series_id) or lessons generated from a group's weekly schedule. */
export async function addLessons(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const tz = profile.timezone;
  const target = parseTarget(String(fd.get("target") ?? ""));
  const date = String(fd.get("date") ?? "");
  if (!target) return { error: "Choose a student or group." };
  if (!isValidDate(date)) return { error: "Pick a date." };
  const weeks = Math.min(52, Math.max(2, Math.round(Number(fd.get("weeks")) || 12)));
  const base = { tutor_id: profile.id, kind: target.groupId ? "group" : "individual", student_id: target.studentId ?? null, group_id: target.groupId ?? null };
  const rows: Record<string, unknown>[] = [];

  if (target.groupId && fd.get("use_schedule") === "on") {
    const { data: g } = await supabase.from("groups").select("schedule").eq("id", target.groupId).eq("tutor_id", profile.id).maybeSingle();
    const slots = ((g?.schedule ?? []) as ScheduleSlot[]);
    if (!slots.length) return { error: "This group has no weekly schedule yet." };
    for (const slot of slots) {
      const series = crypto.randomUUID(); // one series per weekly slot, so "all future lessons" works
      const first = addDays(date, (slot.weekday - weekdayOf(date) + 7) % 7);
      for (let i = 0; i < weeks; i++) {
        const start = zonedToUtc(addDays(first, 7 * i), slot.time, tz);
        rows.push({ ...base, start_time: start.toISOString(), end_time: new Date(start.getTime() + slot.duration_min * 60000).toISOString(), series_id: series });
      }
    }
  } else {
    const time = String(fd.get("time") ?? "");
    const duration = Math.round(Number(fd.get("duration")));
    if (!isValidTime(time)) return { error: "Pick a start time." };
    if (![30, 45, 60, 90, 120].includes(duration)) return { error: "Choose a lesson length." };
    const repeat = fd.get("repeat") === "on";
    const series = repeat ? crypto.randomUUID() : null;
    for (let i = 0; i < (repeat ? weeks : 1); i++) {
      const start = zonedToUtc(addDays(date, 7 * i), time, tz);
      rows.push({ ...base, start_time: start.toISOString(), end_time: new Date(start.getTime() + duration * 60000).toISOString(), series_id: series });
    }
  }
  const { error } = await supabase.from("lessons").insert(rows);
  if (error) return { error: error.code === "23P01" ? "One of these lessons overlaps another lesson of yours. Nothing was added." : error.code === "42501" ? "That student or group is not yours." : "Could not add the lessons." };
  refresh();
  return { ok: true, message: `${rows.length} lesson${rows.length === 1 ? "" : "s"} added` };
}

export async function attachTemplate(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = lessonId(fd);
  const tpl = String(fd.get("template_id") ?? "");
  if (tpl && !UUID.test(tpl)) return { error: "Invalid template." };
  const { data, error } = await supabase.from("lessons").update({ template_id: tpl || null }).eq("id", id).eq("tutor_id", profile.id).select("id");
  if (error || !data?.length) return { error: "Could not attach the template." };
  refresh();
  return { ok: true };
}

export async function requestReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const r = await proposeReschedule(supabase, fd, profile.timezone, "request");
  if (r.ok) refresh();
  return r;
}
export async function acceptReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await tutor();
  const r = await respondReschedule(supabase, fd, "accept");
  if (r.ok) refresh();
  return r;
}
export async function declineReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await tutor();
  const r = await respondReschedule(supabase, fd, "decline");
  if (r.ok) refresh();
  return r;
}
export async function counterReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const r = await proposeReschedule(supabase, fd, profile.timezone, "counter");
  if (r.ok) refresh();
  return r;
}

const STATUSES = ["present", "no_show", "excused"];

/** Members come from the database, never from the browser. complete_lesson() bills + writes the ledger atomically. */
export async function completeLesson(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = lessonId(fd);
  const { data: l } = await supabase.from("lessons").select("kind,student_id,group_id").eq("id", id).eq("tutor_id", profile.id).maybeSingle();
  if (!l) return { error: "Lesson not found." };
  let ids: string[] = l.student_id ? [l.student_id] : [];
  if (l.group_id) {
    const { data } = await supabase.from("group_members").select("student_id").eq("group_id", l.group_id);
    ids = ((data ?? []) as { student_id: string }[]).map((m) => m.student_id);
  }
  const attendance = ids.map((student_id) => {
    const v = String(fd.get(`att_${student_id}`) ?? "present");
    return { student_id, status: STATUSES.includes(v) ? v : "present" };
  });
  const { error } = await supabase.rpc("complete_lesson", { p_lesson: id, p_attendance: attendance });
  if (error) return { error: friendly(error) };
  refresh();
  return { ok: true };
}

/** Cancel + a zero-lesson ledger note per student (>12h notice keeps the balance). */
export async function cancelLesson(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = lessonId(fd);
  const { data: l } = await supabase.from("lessons").select("student_id,group_id,start_time,status").eq("id", id).eq("tutor_id", profile.id).maybeSingle();
  if (!l || l.status !== "scheduled") return { error: "Lesson not found or already closed." };
  const early = Date.parse(l.start_time) - Date.now() >= 12 * 3.6e6;
  const { error } = await supabase.from("lessons").update({ status: "cancelled", late_change: !early, reschedule_status: "none" }).eq("id", id).eq("tutor_id", profile.id);
  if (error) return { error: "Could not cancel the lesson." };

  let ids: string[] = l.student_id ? [l.student_id] : [];
  if (l.group_id) {
    const { data } = await supabase.from("group_members").select("student_id").eq("group_id", l.group_id);
    ids = ((data ?? []) as { student_id: string }[]).map((m) => m.student_id);
  }
  if (ids.length) {
    const { data: ts } = await supabase.from("tutor_students").select("student_id,currency").in("student_id", ids);
    await supabase.from("billing_ledger").insert(((ts ?? []) as { student_id: string; currency: string }[]).map((s) => ({
      student_id: s.student_id, tutor_id: profile.id, lesson_id: id, delta_lessons: 0, amount: 0, currency: s.currency,
      description: early ? "Cancelled >12h notice — balance preserved" : "Cancelled <12h notice — no automatic charge",
    })));
  }
  refresh();
  return { ok: true };
}
