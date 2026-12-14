"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { createAssignment, dueFromDate, launchInLesson } from "@/lib/tutor/assign";
import {
  AUDIO_EXT, MATERIAL_KINDS, TEMPLATE_ITEMS, UUID, isAllowedEmbed, normalizeHttpUrl, parseTags, parseTarget, type MaterialKind,
} from "@/lib/tutor/validate";
import { LEVELS, type ActionState } from "@/lib/tutor/types";

async function tutor() {
  const { profile } = await requireRole("tutor");
  return { profile, supabase: await createClient() };
}
const refresh = () => revalidatePath("/tutor/templates");
const level = (v: FormDataEntryValue | null) => {
  const l = String(v ?? "");
  return (LEVELS as readonly string[]).includes(l) ? l : null;
};

// ---------- templates ----------
export async function saveTemplate(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const id = String(fd.get("id") ?? "");
  const title = String(fd.get("title") ?? "").trim();
  if (!title || title.length > 120) return { error: "Enter a title (up to 120 characters)." };
  const items = fd.getAll("item").map(String).filter((i) => (TEMPLATE_ITEMS as readonly string[]).includes(i));
  const fields = {
    title, level: level(fd.get("level")), items,
    prewritten_notes: String(fd.get("notes") ?? "").slice(0, 5000),
    default_homework: String(fd.get("homework") ?? "").slice(0, 2000),
  };

  let templateId = id;
  if (id) {
    if (!UUID.test(id)) return { error: "Invalid template." };
    const { data, error } = await supabase.from("templates").update(fields)
      .eq("id", id).eq("owner_id", profile.id).is("parent_template_id", null).select("id");
    if (error || !data?.length) return { error: "You can only edit your own templates." };
  } else {
    const { data, error } = await supabase.from("templates").insert({ ...fields, owner_id: profile.id }).select("id").single();
    if (error || !data) return { error: "Could not create the template." };
    templateId = data.id;
  }

  // Link materials. Only ids the tutor can actually see (own or school bank) are kept.
  const wanted = [...new Set(fd.getAll("material_id").map(String).filter((m) => UUID.test(m)))];
  const { data: visible } = wanted.length ? await supabase.from("materials").select("id").in("id", wanted) : { data: [] };
  const ok = ((visible ?? []) as { id: string }[]).map((m) => m.id);
  await supabase.from("template_items").delete().eq("template_id", templateId);
  if (ok.length) {
    const { error } = await supabase.from("template_items").insert(ok.map((material_id, position) => ({ template_id: templateId, material_id, position })));
    if (error) return { error: "Saved, but the materials could not be attached." };
  }
  refresh();
  return { ok: true };
}

export async function deleteTemplate(fd: FormData) {
  const { profile, supabase } = await tutor();
  const id = String(fd.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid template.");
  const { error } = await supabase.from("templates").delete().eq("id", id).eq("owner_id", profile.id);
  if (error) throw new Error(error.message);
  refresh();
}

/**
 * "Use for Student / Group": clone the master (copy_template RPC), apply the tutor's edits to the COPY only,
 * then either assign it as homework or launch it in a live lesson.
 */
export async function applyTemplate(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const templateId = String(fd.get("template_id") ?? "");
  const target = parseTarget(String(fd.get("target") ?? ""));
  const mode = String(fd.get("mode"));
  if (!UUID.test(templateId) || !target) return { error: "Choose a student or group." };
  if (!["assign", "launch"].includes(mode)) return { error: "Choose Launch or Assign." };
  const title = String(fd.get("title") ?? "").trim() || "Lesson";

  const { data: copyId, error } = await supabase.rpc("copy_template", {
    p_template: templateId, p_student: target.studentId ?? null, p_group: target.groupId ?? null, p_title: title.slice(0, 120),
  });
  if (error || !copyId) return { error: "Could not copy the template." };

  const notes = String(fd.get("notes") ?? "").slice(0, 5000);
  const homework = String(fd.get("homework") ?? "").slice(0, 2000);
  await supabase.from("templates").update({ prewritten_notes: notes, default_homework: homework }).eq("id", copyId).eq("owner_id", profile.id);

  if (mode === "assign") {
    try {
      await createAssignment(supabase, profile.id, {
        ...target, templateId: copyId as string, title, instructions: homework, due: dueFromDate(String(fd.get("due") ?? "")),
      });
    } catch (e) { return { error: e instanceof Error ? e.message : "Could not assign." }; }
    refresh();
    return { ok: true, message: "Assigned as homework. The master template was not changed." };
  }

  const res = await launchInLesson(supabase, profile.id, target, copyId as string);
  if (res.error || !res.id) return { error: res.error ?? "Could not launch the lesson." };
  redirect(`/tutor/lesson/${res.id}`);
}

// ---------- materials ----------
export type MaterialInput = { title: string; kind: string; storagePath?: string; url?: string; tags: string; level?: string; cards?: string };

/** Files are uploaded straight from the browser to Storage (RLS: own folder). This action then records the row. */
export async function createMaterial(input: MaterialInput): Promise<ActionState> {
  const { profile, supabase } = await tutor();
  const cleanup = async () => { if (input.storagePath?.startsWith(`${profile.id}/`)) await supabase.storage.from("materials").remove([input.storagePath]); };
  const title = String(input.title ?? "").trim();
  const kind = input.kind as MaterialKind;
  if (!title || title.length > 120) { await cleanup(); return { error: "Enter a title (up to 120 characters)." }; }
  if (!(MATERIAL_KINDS as readonly string[]).includes(kind)) { await cleanup(); return { error: "Choose a type." }; }

  const row: Record<string, unknown> = { owner_id: profile.id, title, kind, tags: parseTags(input.tags ?? ""), level: level(input.level ?? null) };

  if (kind === "pdf" || kind === "audio") {
    const path = input.storagePath ?? "";
    const ext = path.split(".").pop()?.toLowerCase() ?? "";
    const valid = path.startsWith(`${profile.id}/`) && !path.includes("..") && (kind === "pdf" ? ext === "pdf" : AUDIO_EXT.includes(ext));
    if (!valid) { await cleanup(); return { error: kind === "pdf" ? "Upload a PDF file." : "Upload an MP3, M4A, WAV, OGG or AAC file." }; }
    row.storage_path = path;
  } else if (kind === "link" || kind === "embed") {
    const { value, error } = normalizeHttpUrl(input.url ?? "");
    if (error || !value) return { error: error ?? "Enter a link." };
    if (kind === "embed" && !isAllowedEmbed(value)) return { error: "Embeds are limited to Wordwall, LearningApps, Miro and Quizlet." };
    row.url = value;
  } else {
    // flashcards: one "term - definition" per line
    const cards = String(input.cards ?? "").split("\n").map((l) => l.split(/\s+[-|–]\s+/)).filter((p) => p.length >= 2 && p[0].trim() && p[1].trim())
      .map((p) => ({ front: p[0].trim().slice(0, 120), back: p.slice(1).join(" - ").trim().slice(0, 240) })).slice(0, 100);
    if (cards.length < 2) return { error: "Add at least 2 cards, one per line: term - definition." };
    row.config = { type: "flashcards", cards };
  }

  const { error } = await supabase.from("materials").insert(row);
  if (error) { await cleanup(); return { error: "Could not save the material." }; }
  refresh();
  return { ok: true };
}

export async function updateMaterial(fd: FormData) {
  const { profile, supabase } = await tutor();
  const id = String(fd.get("id") ?? "");
  const title = String(fd.get("title") ?? "").trim();
  if (!UUID.test(id) || !title || title.length > 120) throw new Error("Invalid material.");
  const { error } = await supabase.from("materials")
    .update({ title, tags: parseTags(String(fd.get("tags") ?? "")), level: level(fd.get("level")) }).eq("id", id).eq("owner_id", profile.id);
  if (error) throw new Error(error.message);
  refresh();
}

export async function deleteMaterial(fd: FormData) {
  const { profile, supabase } = await tutor();
  const id = String(fd.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Invalid material.");
  const { data: m } = await supabase.from("materials").select("storage_path").eq("id", id).eq("owner_id", profile.id).maybeSingle();
  const { error } = await supabase.from("materials").delete().eq("id", id).eq("owner_id", profile.id);
  if (error) throw new Error(error.message);
  if (m?.storage_path) await supabase.storage.from("materials").remove([m.storage_path as string]);
  refresh();
}

export async function assignMaterial(fd: FormData) {
  const { profile, supabase } = await tutor();
  const id = String(fd.get("material_id") ?? "");
  const target = parseTarget(String(fd.get("target") ?? ""));
  if (!UUID.test(id) || !target) throw new Error("Choose a student or group.");
  const { data: m } = await supabase.from("materials").select("title").eq("id", id).maybeSingle();
  if (!m) throw new Error("Material not found.");
  await createAssignment(supabase, profile.id, { ...target, materialId: id, title: m.title, instructions: "" });
  revalidatePath("/tutor", "layout");
}
