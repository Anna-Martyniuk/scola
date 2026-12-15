"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Eye, EyeOff, FileText, Gamepad2, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { normalizeStage, shuffle, type LiveMaterial, type StageState } from "@/lib/live/types";
import { Whiteboard } from "./Whiteboard";
import { AudioPlayer, EmbedFrame, Flashcards, Matching, PdfFrame } from "./StageViews";
import { MeetControl } from "./MeetControl";

type Props = {
  lessonId: string; title: string; whenLabel: string; meetingUrl: string | null;
  template: { title: string; notes: string; homework: string } | null; materials: LiveMaterial[];
  initial: { notes: string; stage: StageState; synced: boolean }; completeHref: string;
};
const TABS = [["board", "Whiteboard", PenLine], ["game", "Game / embed", Gamepad2], ["material", "PDF / audio", FileText]] as const;

export function TutorRoom({ lessonId, title, whenLabel, meetingUrl, template, materials, initial, completeHref }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [stage, setStage] = useState(initial.stage);
  const [notes, setNotes] = useState(initial.notes);
  const [synced, setSynced] = useState(initial.synced);
  const [tab, setTab] = useState<"stage" | "notes">("stage");
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const [msg, setMsg] = useState<string | null>(null);
  const latest = useRef(initial.stage);
  const stageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notesTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chan = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    const ch = supabase.channel(`lesson:${lessonId}`);
    ch.subscribe();
    chan.current = ch;
    return () => { supabase.removeChannel(ch); };
  }, [supabase, lessonId]);

  // A cached page can be older than the database, and this client is the only writer: always start from the saved state.
  useEffect(() => {
    let alive = true;
    supabase.from("lesson_live_state").select("live_notes,active_stage_state,is_student_synced").eq("lesson_id", lessonId).maybeSingle()
      .then(({ data }) => {
        if (!alive || !data) return;
        const s = normalizeStage(data.active_stage_state);
        latest.current = s; setStage(s); setNotes(data.live_notes ?? ""); setSynced(!!data.is_student_synced);
      });
    return () => { alive = false; };
  }, [supabase, lessonId]);

  const pushStage = useCallback(async () => {
    setStatus("saving");
    const { error } = await supabase.from("lesson_live_state").update({ active_stage_state: latest.current }).eq("lesson_id", lessonId);
    setStatus(error ? "error" : "saved");
  }, [supabase, lessonId]);

  // Throttled (~400 ms, trailing): smooth drawing without hammering the database.
  const update = (fn: (s: StageState) => StageState) => {
    const next = fn(latest.current);
    latest.current = next; setStage(next);
    if (!stageTimer.current) stageTimer.current = setTimeout(() => { stageTimer.current = null; void pushStage(); }, 400);
  };

  const onNotes = (v: string) => {
    setNotes(v); setStatus("saving");
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(async () => {
      const { error } = await supabase.from("lesson_live_state").update({ live_notes: v }).eq("lesson_id", lessonId);
      setStatus(error ? "error" : "saved");
    }, 700);
  };

  // Presenter toggle. Hidden = the student's RLS stops returning the row, so prep work stays private.
  const toggleSync = async (on: boolean) => {
    if (on) { if (stageTimer.current) { clearTimeout(stageTimer.current); stageTimer.current = null; } await pushStage(); }
    const { error } = await supabase.from("lesson_live_state").update({ is_student_synced: on }).eq("lesson_id", lessonId);
    if (error) { setStatus("error"); return; }
    setSynced(on);
    void chan.current?.send({ type: "broadcast", event: "synced", payload: { on } });
  };

  const show = async (m: LiveMaterial) => {
    setMsg(null);
    if (m.kind === "game") {
      update((s) => ({ ...s, stage: "game", game: { mode: "flash", title: m.title, cards: m.cards, url: "", idx: 0, flip: false, order: shuffle(Math.min(m.cards.length, 8)), matched: [] } }));
    } else if (m.kind === "embed" && m.url) {
      update((s) => ({ ...s, stage: "game", game: { ...s.game, mode: "embed", title: m.title, url: m.url!, cards: [] } }));
    } else if ((m.kind === "pdf" || m.kind === "audio") && m.storage_path) {
      const { data, error } = await supabase.storage.from("materials").createSignedUrl(m.storage_path, 4 * 3600);
      if (error || !data) { setMsg("Could not open that file."); return; }
      update((s) => ({ ...s, stage: "material", material: { kind: m.kind as "pdf" | "audio", title: m.title, url: data.signedUrl, page: 1 } }));
    }
    setTab("stage");
  };
  const g = stage.game;
  const setMode = (mode: "flash" | "match") =>
    update((s) => ({ ...s, game: { ...s.game, mode, idx: 0, flip: false, matched: [], order: mode === "match" ? shuffle(Math.min(s.game.cards.length, 8)) : s.game.order } }));
  const showable = materials.filter((m) => ["pdf", "audio", "game", "embed"].includes(m.kind)).sort((a, b) => Number(b.inTemplate) - Number(a.inTemplate));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0"><h1 className="truncate text-xl font-semibold">{title}</h1><p className="text-sm text-slate-500">{whenLabel}</p></div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">{status === "saving" ? "Saving…" : status === "error" ? "Not saved" : "Saved"}</span>
          <Link href={completeHref} className="rounded-xl border border-scola-line bg-white px-3 py-2 text-sm hover:bg-scola-bg">Finish & log attendance</Link>
        </div>
      </div>

      <div className="mb-3 flex rounded-xl border border-scola-line bg-white p-1 md:hidden">
        {([["stage", "Stage"], ["notes", "Notes & call"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex-1 rounded-lg py-1.5 text-sm", tab === k ? "bg-scola-primary text-white" : "text-slate-600")}>{l}</button>
        ))}
      </div>

      <div className="md:grid md:grid-cols-5 md:gap-4">
        <div className={cn("space-y-4 md:col-span-2", tab === "stage" && "hidden md:block")}>
          <Card>
            <MeetControl lessonId={lessonId} url={meetingUrl} />
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-scola-line pt-3">
              <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium", synced ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}>
                {synced ? <Eye size={13} /> : <EyeOff size={13} />}Student View: {synced ? "Synced" : "Hidden (Prep)"}
              </span>
              <Button type="button" variant="ghost" className="!py-1 text-xs" onClick={() => toggleSync(!synced)}>{synced ? "Hide (prep)" : "Show to student"}</Button>
            </div>
          </Card>
          <Card>
            <p className="mb-2 font-medium">Live shared notes</p>
            <textarea value={notes} onChange={(e) => onNotes(e.target.value)} rows={8} maxLength={20000}
              className="w-full resize-none rounded-xl border border-scola-line bg-scola-soft p-3 text-sm outline-none focus:border-scola-primary" />
          </Card>
          {template && (
            <Card>
              <p className="font-medium">{template.title}</p>
              {template.notes && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{template.notes}</p>}
              {template.homework && <p className="mt-2 text-xs text-slate-500">Homework: {template.homework}</p>}
              <Button type="button" variant="ghost" className="mt-2 !py-1 text-xs" onClick={() => onNotes(notes ? `${notes}\n${template.notes}` : template.notes)}>Add template notes to shared notes</Button>
            </Card>
          )}
          <Card>
            <p className="mb-2 font-medium">Show on stage</p>
            {msg && <p role="alert" className="mb-2 text-xs text-red-600">{msg}</p>}
            {showable.length === 0 ? <p className="text-sm text-slate-500">Add PDFs, audio, games or embeds in the Material Library.</p> : (
              <div className="max-h-56 space-y-1 overflow-y-auto">
                {showable.map((m) => (
                  <button key={m.id} onClick={() => show(m)} className="flex w-full items-center gap-2 rounded-xl border border-scola-line px-3 py-2 text-left text-sm hover:bg-scola-bg">
                    <span className="min-w-0 flex-1 truncate">{m.title}</span>
                    {m.inTemplate && <Pill tone="green">Template</Pill>}<Pill tone="slate">{m.kind}</Pill>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card className={cn("md:col-span-3", tab === "notes" && "hidden md:block")}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-xl bg-scola-bg p-1">
              {TABS.map(([k, label, Icon]) => (
                <button key={k} onClick={() => update((s) => ({ ...s, stage: k }))}
                  className={cn("flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm", stage.stage === k ? "bg-scola-primary text-white" : "text-slate-600")}><Icon size={14} />{label}</button>
              ))}
            </div>
            <Pill tone={synced ? "green" : "amber"}>{synced ? "Student sees this" : "Private: students can't see changes"}</Pill>
          </div>

          {stage.stage === "board" && <Whiteboard strokes={stage.strokes} editable onStrokes={(s) => update((st) => ({ ...st, strokes: s }))} />}

          {stage.stage === "game" && (
            g.mode === "embed" ? <EmbedFrame url={g.url} /> : g.mode && g.cards.length ? (
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{g.title}</p>
                  <div className="flex gap-1">
                    {(["flash", "match"] as const).map((m) => (
                      <button key={m} onClick={() => setMode(m)} className={cn("rounded-full border px-3 py-1 text-xs", g.mode === m ? "border-scola-primary bg-sky-50 text-scola-primary" : "border-scola-line")}>{m === "flash" ? "Flashcards" : "Matching"}</button>
                    ))}
                  </div>
                </div>
                {g.mode === "flash"
                  ? <Flashcards cards={g.cards} idx={g.idx} flip={g.flip}
                      onFlip={() => update((s) => ({ ...s, game: { ...s.game, flip: !s.game.flip } }))}
                      onNext={() => update((s) => ({ ...s, game: { ...s.game, idx: (s.game.idx + 1) % s.game.cards.length, flip: false } }))} />
                  : <Matching cards={g.cards} order={g.order} matched={g.matched}
                      onMatch={(i) => update((s) => ({ ...s, game: { ...s.game, matched: [...new Set([...s.game.matched, i])] } }))} />}
              </div>
            ) : <p className="text-sm text-slate-500">Pick a flashcard set or an embed from “Show on stage”.</p>
          )}

          {stage.stage === "material" && (
            stage.material.kind === "pdf" ? <PdfFrame url={stage.material.url} page={stage.material.page} onPage={(p) => update((s) => ({ ...s, material: { ...s.material, page: p } }))} />
            : stage.material.kind === "audio" ? <AudioPlayer url={stage.material.url} title={stage.material.title} />
            : <p className="text-sm text-slate-500">Pick a PDF or audio file from “Show on stage”.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
