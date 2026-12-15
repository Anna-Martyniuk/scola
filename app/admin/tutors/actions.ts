"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";
import { UUID } from "@/lib/tutor/validate";
import type { ActionState } from "@/lib/tutor/types";

async function admin() {
  const { profile } = await requireRole("admin");
  return { me: profile, supabase: await createClient() }; // RLS: admins can manage invites, profiles, assignments
}
const refresh = () => { revalidatePath("/admin/tutors"); revalidatePath("/admin/overview"); };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const newToken = () => randomBytes(24).toString("hex");

/** Creates a one-time invitation. The person opens /activate/<token> and sets their own password. */
export async function createAccount(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { me, supabase } = await admin();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const full_name = String(fd.get("full_name") ?? "").trim().slice(0, 80);
  const role = String(fd.get("role"));
  const tutorId = String(fd.get("tutor_id") ?? "");
  if (!full_name) return { error: "Enter the person's name." };
  if (!EMAIL.test(email)) return { error: "Enter a valid email address." };
  if (role !== "tutor" && role !== "student") return { error: "Choose Tutor or Student." };
  let assigned: string | null = null;
  if (role === "student" && tutorId) {
    if (!UUID.test(tutorId)) return { error: "Invalid tutor." };
    const { data: t } = await supabase.from("profiles").select("id").eq("id", tutorId).eq("role", "tutor").neq("status", "archived").maybeSingle();
    if (!t) return { error: "That tutor was not found." };
    assigned = tutorId;
  }
  const { data: existing } = await supabase.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existing) return { error: "An account with this email already exists." };

  const { data, error } = await supabase.from("invites")
    .insert({ email, full_name, role, assigned_tutor_id: assigned, created_by: me.id, token: newToken() }).select("token").single();
  if (error || !data) return { error: error?.code === "23505" ? "A pending invitation for this email already exists. Regenerate it below." : "Could not create the invitation." };
  refresh();
  return { ok: true, message: `${await siteUrl()}/activate/${data.token}` };
}

export async function regenerateInvite(fd: FormData) {
  const { supabase } = await admin();
  const id = String(fd.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid invitation.");
  const { data, error } = await supabase.from("invites")
    .update({ token: newToken(), expires_at: new Date(Date.now() + 7 * 864e5).toISOString() }).eq("id", id).eq("used", false).select("id");
  if (error || !data?.length) throw new Error("That invitation was already used or no longer exists.");
  refresh();
}

export async function revokeInvite(fd: FormData) {
  const { supabase } = await admin();
  const id = String(fd.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid invitation.");
  const { error } = await supabase.from("invites").delete().eq("id", id).eq("used", false);
  if (error) throw new Error("Could not revoke the invitation.");
  refresh();
}

/** Instant reassignment. DB triggers validate roles and clean up the old tutor's groups and future lessons. */
export async function reassignStudent(studentId: string, tutorId: string): Promise<ActionState> {
  const { supabase } = await admin();
  if (!UUID.test(studentId) || !UUID.test(tutorId)) return { error: "Invalid request." };
  const { data: t } = await supabase.from("profiles").select("id").eq("id", tutorId).eq("role", "tutor").neq("status", "archived").maybeSingle();
  if (!t) return { error: "That tutor is not available." };
  const { data, error } = await createAdminClient()
    .from("tutor_students")
    .upsert({ student_id: studentId, tutor_id: tutorId }, { onConflict: "student_id" })
    .select("student_id");
  if (error || !data?.length) return { error: "Could not reassign the student." };
  refresh();
  revalidatePath("/tutor", "layout");
  return { ok: true };
}

/** Edit name / suspend. "Suspended" = status archived: no data access and the auth login is banned. */
export async function updateUser(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { me, supabase } = await admin();
  const id = String(fd.get("id") ?? "");
  const full_name = String(fd.get("full_name") ?? "").trim().slice(0, 80);
  const want = String(fd.get("status"));
  if (!UUID.test(id) || !full_name || !["active", "archived"].includes(want)) return { error: "Enter a name and choose a status." };
  const { data: cur } = await supabase.from("profiles").select("status").eq("id", id).maybeSingle();
  if (!cur) return { error: "User not found." };
  if (id === me.id && want === "archived") return { error: "You cannot suspend your own account." };

  const patch: { full_name: string; status?: string } = { full_name };
  if (want === "archived" && cur.status !== "archived") patch.status = "archived";
  if (want === "active" && cur.status === "archived") patch.status = "active"; // a tutor's "paused" student stays paused
  const { data, error } = await supabase.from("profiles").update(patch).eq("id", id).select("id");
  if (error || !data?.length) return { error: "Could not save the changes." };

  if (patch.status) {
    const { error: banError } = await createAdminClient().auth.admin.updateUserById(id, { ban_duration: patch.status === "archived" ? "876000h" : "none" });
    if (banError) return { error: "Saved, but the login could not be updated. Please try again." };
  }
  refresh();
  return { ok: true };
}

/** Permanently removes the account: auth.users via the service role (the profile row cascades). */
export async function deleteUser(fd: FormData) {
  const { me, supabase } = await admin();
  const id = String(fd.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid user.");
  if (id === me.id) throw new Error("You cannot delete your own account.");
  const { data: u } = await supabase.from("profiles").select("role").eq("id", id).maybeSingle();
  if (!u) throw new Error("User not found.");
  const sb = createAdminClient();

  if (u.role === "admin") {
    const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) <= 1) throw new Error("You cannot delete the last administrator.");
  }
  if (u.role === "tutor") {
    const head = { count: "exact" as const, head: true };
    const [s, g, l, b] = await Promise.all([
      sb.from("tutor_students").select("student_id", head).eq("tutor_id", id), sb.from("groups").select("id", head).eq("tutor_id", id),
      sb.from("lessons").select("id", head).eq("tutor_id", id), sb.from("billing_ledger").select("id", head).eq("tutor_id", id),
    ]);
    if ((s.count ?? 0) > 0) throw new Error("Reassign this tutor's students first.");
    if ((g.count ?? 0) + (l.count ?? 0) + (b.count ?? 0) > 0) throw new Error("This tutor has groups, lessons or billing history that must be kept. Suspend the account instead.");
  }
  const { error } = await sb.auth.admin.deleteUser(id);
  if (error) throw new Error("Could not delete the user.");
  await sb.from("profiles").delete().eq("id", id); // no-op when the cascade already removed it
  refresh();
}
