import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/format";
import { dateKey } from "@/lib/calendar";
import { UUID } from "@/lib/tutor/validate";
import { getMaterials } from "@/lib/tutor/library";
import { normalizeStage, type LiveMaterial } from "@/lib/live/types";
import { TutorRoom } from "@/components/live/TutorRoom";

export const metadata: Metadata = { title: "Live Lesson" };

type L = { id: string; kind: string; student_id: string | null; group_id: string | null; start_time: string; template_id: string | null; meeting_url: string | null };

export default async function LessonRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { profile } = await requireRole("tutor");
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("lessons_with_url").select("id,kind,student_id,group_id,start_time,template_id,meeting_url")
    .eq("id", id).eq("tutor_id", profile.id).maybeSingle();
  const l = data as L | null;
  if (!l) notFound();

  const [who, live, tpl, lib] = await Promise.all([
    l.group_id ? supabase.from("groups").select("name").eq("id", l.group_id).maybeSingle()
      : supabase.from("profiles").select("full_name").eq("id", l.student_id!).maybeSingle(),
    supabase.from("lesson_live_state").select("live_notes,active_stage_state,is_student_synced").eq("lesson_id", id).maybeSingle(),
    l.template_id ? supabase.from("templates").select("title,prewritten_notes,default_homework,template_items(material_id)").eq("id", l.template_id).maybeSingle() : Promise.resolve({ data: null }),
    getMaterials(),
  ]);
  const w = who.data as { name?: string; full_name?: string } | null;
  const name = w?.name ?? w?.full_name ?? "Lesson";
  const row = live.data as { live_notes: string; active_stage_state: unknown; is_student_synced: boolean } | null;
  if (!row) notFound();
  const t = tpl.data as { title: string; prewritten_notes: string; default_homework: string; template_items: { material_id: string }[] } | null;
  const inTpl = new Set((t?.template_items ?? []).map((i) => i.material_id));
  const materials: LiveMaterial[] = lib.all.map((m) => ({
    id: m.id, title: m.title, kind: m.kind, storage_path: m.storage_path, url: m.url, cards: m.config?.cards ?? [], inTemplate: inTpl.has(m.id),
  }));
  const tz = profile.timezone;

  return (
    <TutorRoom lessonId={id} title={name} whenLabel={fmtDateTime(l.start_time, tz)} meetingUrl={l.meeting_url}
      template={t ? { title: t.title, notes: t.prewritten_notes, homework: t.default_homework } : null} materials={materials}
      initial={{ notes: row.live_notes, stage: normalizeStage(row.active_stage_state), synced: row.is_student_synced }}
      completeHref={`/tutor/calendar?view=week&date=${dateKey(l.start_time, tz)}&lesson=${id}&mode=complete`} />
  );
}
