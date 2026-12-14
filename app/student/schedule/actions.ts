"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { proposeReschedule, respondReschedule } from "@/lib/reschedule";
import type { ActionState } from "@/lib/tutor/types";

async function student() {
  const { profile } = await requireRole("student");
  return { profile, supabase: await createClient() };
}
const refresh = () => { revalidatePath("/student/schedule"); revalidatePath("/tutor/calendar"); };

export async function requestReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await student();
  const r = await proposeReschedule(supabase, fd, profile.timezone, "request");
  if (r.ok) refresh();
  return r;
}
export async function acceptReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await student();
  const r = await respondReschedule(supabase, fd, "accept");
  if (r.ok) refresh();
  return r;
}
export async function declineReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await student();
  const r = await respondReschedule(supabase, fd, "decline");
  if (r.ok) refresh();
  return r;
}
export async function counterReschedule(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await student();
  const r = await proposeReschedule(supabase, fd, profile.timezone, "counter");
  if (r.ok) refresh();
  return r;
}
