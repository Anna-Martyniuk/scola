import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { MaterialRow, Targets, TemplateRow } from "./library-types";

// Runs as the tutor: RLS returns their own rows plus anything published to the school bank.

export async function getMaterials(tag?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("materials")
    .select("id,owner_id,title,kind,storage_path,url,tags,level,config,shared_in_school_bank,created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const all = (data ?? []) as MaterialRow[];
  const tags = [...new Set(all.flatMap((m) => m.tags ?? []))].sort();
  const items = tag ? all.filter((m) => m.tags?.includes(tag)) : all;

  // Private bucket: short-lived signed URLs for PDFs / audio.
  const paths = items.map((m) => m.storage_path).filter((p): p is string => !!p);
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("materials").createSignedUrls(paths, 3600);
    const byPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
    for (const m of items) m.signed_url = m.storage_path ? byPath.get(m.storage_path) ?? null : null;
  }
  return { items, tags, all };
}

export async function getTemplates() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("templates")
    .select("id,owner_id,title,level,items,prewritten_notes,default_homework,shared_in_school_bank,template_items(position,material:materials(id,title,kind))")
    .is("parent_template_id", null) // masters only; customised copies stay hidden
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as TemplateRow[];
  for (const t of rows) t.template_items.sort((a, b) => a.position - b.position);
  return rows;
}

export async function getTargets(tutorId: string): Promise<Targets> {
  const supabase = await createClient();
  const [{ data: st }, { data: gr }] = await Promise.all([
    supabase.from("tutor_students").select("student_id,student:profiles!student_id(full_name,email,status)").eq("tutor_id", tutorId),
    supabase.from("groups").select("id,name").eq("tutor_id", tutorId).neq("status", "archived").order("name"),
  ]);
  type S = { student_id: string; student: { full_name: string; email: string; status: string } | null };
  const students = ((st ?? []) as unknown as S[])
    .filter((r) => r.student && r.student.status !== "archived")
    .map((r) => ({ id: r.student_id, name: r.student!.full_name || r.student!.email }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { students, groups: ((gr ?? []) as { id: string; name: string }[]) };
}
