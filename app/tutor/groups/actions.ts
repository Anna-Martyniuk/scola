"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { normalizeMeetingUrl } from "@/lib/format";
import { createAssignment, dueFromDate } from "@/lib/tutor/assign";
import { UUID, parseSchedule } from "@/lib/tutor/validate";
import type { ActionState } from "@/lib/tutor/types";

async function tutor() {
  const { profile } = await requireRole("tutor");
  return { profile, supabase: await createClient() };
}
const gid = (fd: FormData) => {
  const id = String(fd.get("group_id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid group.");
  return id;
};
const refresh = (id?: string) => {
  revalidatePath("/tutor/students");
  if (id) revalidatePath(`/tutor/groups/${id}`);
};

function readGroupFields(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  const level = String(fd.get("level") ?? "").trim().slice(0, 20) || null;
  const sched = parseSchedule(String(fd.get("schedule") ?? "[]"));
  if (!name || name.length > 80) return { error: "Enter a group name (up to 80 characters)." } as const;
  if (sched.error) return { error: sched.error } as const;
  return { name, level, schedule: sched.value } as const;
}

export async function createGroup(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const f = readGroupFields(fd);
  if ("error" in f) return { error: f.error };
  const { data, error } = await supabase.from("groups")
    .insert({ tutor_id: profile.id, name: f.name, level: f.level, schedule: f.schedule, timezone: profile.timezone })
    .select("id").single();
  if (error || !data) return { error: "Could not create the group." };
  refresh();
  redirect(`/tutor/groups/${data.id}`);
}

export async function updateGroup(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = gid(fd);
  const f = readGroupFields(fd);
  if ("error" in f) return { error: f.error };
  const { data, error } = await supabase.from("groups")
    .update({ name: f.name, level: f.level, schedule: f.schedule }).eq("id", id).eq("tutor_id", profile.id).select("id");
  if (error || !data?.length) return { error: "Could not save the group." };
  refresh(id);
  return { ok: true };
}

export async function updateGroupMeetingUrl(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = gid(fd);
  const reset = fd.get("reset") !== null;
  const { value, error: urlError } = normalizeMeetingUrl(reset ? "" : String(fd.get("url") ?? ""));
  if (urlError) return { error: urlError };
  const { data, error } = await supabase.from("groups")
    .update({ custom_meeting_url: value }).eq("id", id).eq("tutor_id", profile.id).select("id");
  if (error || !data?.length) return { error: "Could not save the link." };
  refresh(id);
  return { ok: true };
}

/** Add / remove members to match the checked students. The DB trigger rejects students of other tutors. */
export async function saveMembers(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = gid(fd);
  const wanted = [...new Set(fd.getAll("student_id").map(String))];
  if (!wanted.every((s) => UUID.test(s))) return { error: "Invalid student." };

  const { data: group } = await supabase.from("groups").select("id").eq("id", id).eq("tutor_id", profile.id).maybeSingle();
  if (!group) return { error: "Group not found." };
  const { data: cur } = await supabase.from("group_members").select("student_id").eq("group_id", id);
  const current = ((cur ?? []) as { student_id: string }[]).map((r) => r.student_id);

  const add = wanted.filter((s) => !current.includes(s));
  const remove = current.filter((s) => !wanted.includes(s));
  if (add.length) {
    const { error } = await supabase.from("group_members").insert(add.map((student_id) => ({ group_id: id, student_id })));
    if (error) return { error: "One of the students is not assigned to you." };
  }
  if (remove.length) {
    const { error } = await supabase.from("group_members").delete().eq("group_id", id).in("student_id", remove);
    if (error) return { error: "Could not remove a member." };
  }
  refresh(id);
  return { ok: true, message: `${add.length} added, ${remove.length} removed` };
}

export async function setMemberStatus(fd: FormData) {
  const { supabase } = await tutor();
  const id = gid(fd);
  const student = String(fd.get("student_id") ?? "");
  const status = String(fd.get("status"));
  if (!UUID.test(student) || !["active", "paused"].includes(status)) throw new Error("Invalid request.");
  const { error } = await supabase.from("group_members").update({ member_status: status }).eq("group_id", id).eq("student_id", student);
  if (error) throw new Error(error.message);
  refresh(id);
}

/** Bulk assign a template (as a fresh copy) or a material to every active member. */
export async function bulkAssign(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = gid(fd);
  const [kind, sourceId] = String(fd.get("source") ?? "").split(":");
  if (!UUID.test(sourceId ?? "") || !["t", "m"].includes(kind)) return { error: "Choose a template or material." };
  const instructions = String(fd.get("instructions") ?? "").trim().slice(0, 2000);
  const due = dueFromDate(String(fd.get("due") ?? ""));

  const { data: group } = await supabase.from("groups").select("id").eq("id", id).eq("tutor_id", profile.id).maybeSingle();
  if (!group) return { error: "Group not found." };

  try {
    if (kind === "t") {
      const { data: copyId, error } = await supabase.rpc("copy_template", { p_template: sourceId, p_group: id });
      if (error || !copyId) return { error: "Could not copy the template." };
      const { data: copy } = await supabase.from("templates").select("title,default_homework").eq("id", copyId).single();
      await createAssignment(supabase, profile.id, {
        groupId: id, templateId: copyId as string, title: copy?.title ?? "Homework",
        instructions: instructions || copy?.default_homework || "", due,
      });
    } else {
      const { data: m } = await supabase.from("materials").select("title").eq("id", sourceId).maybeSingle();
      if (!m) return { error: "Material not found." };
      await createAssignment(supabase, profile.id, { groupId: id, materialId: sourceId, title: m.title, instructions, due });
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not assign." };
  }
  const { count } = await supabase.from("group_members").select("student_id", { count: "exact", head: true }).eq("group_id", id).eq("member_status", "active");
  refresh(id);
  return { ok: true, message: `Assigned to ${count ?? 0} student${count === 1 ? "" : "s"}` };
}

export async function archiveGroup(fd: FormData) {
  const { profile, supabase } = await tutor();
  const id = gid(fd);
  const { error } = await supabase.from("groups").update({ status: "archived" }).eq("id", id).eq("tutor_id", profile.id);
  if (error) throw new Error(error.message);
  refresh();
  redirect("/tutor/students?view=groups");
}
