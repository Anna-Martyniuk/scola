"use client";

import { useEffect, useMemo, useState } from "react";
import { Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/pill";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { normalizeStage, type StageState } from "@/lib/live/types";
import { meetingDomain } from "@/lib/format";
import { Whiteboard } from "./Whiteboard";
import { AudioPlayer, EmbedFrame, Flashcards, Matching, PdfFrame } from "./StageViews";

type Live = { notes: string; stage: StageState };
type Row = { live_notes: string; active_stage_state: unknown; is_student_synced: boolean };
const toLive = (r: Row): Live => ({ notes: r.live_notes ?? "", stage: normalizeStage(r.active_stage_state) });

/**
 * Mirrors the tutor in real time. The database row is only readable while the tutor is "Synced"
 * (RLS), so hidden prep work can never reach this screen. A tiny broadcast tells us when it is hidden.
 */
export function StudentRoom({ lessonId, title, tutorName, meetingUrl, finished, initial }: {
  lessonId: string; title: string; tutorName: string; meetingUrl: string | null; finished: boolean; initial: Row | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [live, setLive] = useState<Live | null>(initial ? toLive(initial) : null);
  const [connected, setConnected] = useState(false);
  const [tab, setTab] = useState<"stage" | "notes">("stage");

  useEffect(() => {
    const refetch = async () => {
      const { data } = await supabase.from("lesson_live_state").select("live_notes,active_stage_state,is_student_synced").eq("lesson_id", lessonId).maybeSingle();
      setLive(data && (data as Row).is_student_synced ? toLive(data as Row) : null);
    };
    const ch = supabase.channel(`lesson:${lessonId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "lesson_live_state", filter: `lesson_id=eq.${lessonId}` },
        (p) => { const r = p.new as Row; setLive(r.is_student_synced ? toLive(r) : null); })
      .on("broadcast", { event: "synced" }, ({ payload }) => { if (payload?.on) void refetch(); else setLive(null); })
      .subscribe((s) => { setConnected(s === "SUBSCRIBED"); if (s === "SUBSCRIBED") void refetch(); });
    return () => { supabase.removeChannel(ch); };
  }, [supabase, lessonId]);

  const st = live?.stage;
  const g = st?.game;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0"><h1 className="truncate text-xl font-semibold">{title}</h1><p className="text-sm text-slate-500">with {tutorName}</p></div>
        <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium", connected ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>
          <span className={cn("h-2 w-2 rounded-full", connected ? "animate-pulse bg-emerald-500" : "bg-slate-400")} />{connected ? "Live" : "Connecting…"}
        </span>
      </div>

      <div className="mb-3 flex rounded-xl border border-scola-line bg-white p-1 md:hidden">
        {([["stage", "Stage"], ["notes", "Notes & call"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex-1 rounded-lg py-1.5 text-sm", tab === k ? "bg-scola-primary text-white" : "text-slate-600")}>{l}</button>
        ))}
      </div>

      <div className="md:grid md:grid-cols-5 md:gap-4">
        <div className={cn("space-y-4 md:col-span-2", tab === "stage" && "hidden md:block")}>
          <Card>
            {meetingUrl ? (
              <>
                <a href={meetingUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-scola-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-scola-dark"><Video size={16} />Join Meet / Zoom Call</a>
                <p className="mt-1 text-xs text-slate-400">{meetingDomain(meetingUrl)}</p>
              </>
            ) : <p className="text-sm text-slate-500">Your tutor has not added a call link yet.</p>}
          </Card>
          <Card>
            <p className="mb-2 font-medium">Live shared notes</p>
            <div className="min-h-[120px] whitespace-pre-wrap rounded-xl bg-scola-soft p-3 text-sm">{live ? live.notes || "No notes yet." : "Notes appear when your tutor shares the lesson."}</div>
          </Card>
        </div>

        <Card className={cn("md:col-span-3", tab === "notes" && "hidden md:block")}>
          {finished && !live ? (
            <p className="grid h-52 place-items-center text-center text-sm text-slate-500">This lesson has finished. Notes and homework will appear in your account.</p>
          ) : !live || !st || !g ? (
            <p className="grid h-52 place-items-center text-center text-sm text-slate-500">Your tutor is preparing the next exercise.<br />It will appear here as soon as it is shared.</p>
          ) : (
            <>
              <div className="mb-3"><Pill>Now showing: {st.stage === "board" ? "Whiteboard" : st.stage === "game" ? "Game" : "Material"}</Pill></div>
              {st.stage === "board" && <Whiteboard strokes={st.strokes} editable={false} />}
              {st.stage === "game" && (g.mode === "embed" ? <EmbedFrame url={g.url} /> : g.mode === "flash" ? <Flashcards cards={g.cards} idx={g.idx} flip={g.flip} />
                : g.mode === "match" ? <Matching cards={g.cards} order={g.order} matched={g.matched} /> : <p className="text-sm text-slate-500">Waiting for an activity…</p>)}
              {st.stage === "material" && (st.material.kind === "pdf" ? <PdfFrame url={st.material.url} page={st.material.page} />
                : st.material.kind === "audio" ? <AudioPlayer url={st.material.url} title={st.material.title} /> : <p className="text-sm text-slate-500">Waiting for a file…</p>)}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
