"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, Layers, Video, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Pill } from "@/components/ui/pill";
import { fieldCls } from "@/components/ui/dialog";
import { attachTemplate, cancelLesson, completeLesson, requestReschedule } from "@/app/tutor/calendar/actions";
import type { CalLesson } from "@/lib/calendar";
import type { ActionState } from "@/lib/tutor/types";

type Mode = "menu" | "template" | "reschedule" | "complete" | "cancel";

function useDone(state: ActionState, onClose: () => void) {
  useEffect(() => { if (state.ok) onClose(); }, [state.ok, onClose]);
}
const Err = ({ s }: { s: ActionState }) => (s.error ? <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{s.error}</p> : null);

function TemplateForm({ l, templates, onClose }: { l: CalLesson; templates: { id: string; title: string }[]; onClose: () => void }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(attachTemplate, {});
  useDone(s, onClose);
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="lesson_id" value={l.id} />
      <select name="template_id" defaultValue={l.templateId ?? ""} className={fieldCls}>
        <option value="">No template</option>{templates.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
      </select>
      <Err s={s} /><Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Save template"}</Button>
    </form>
  );
}

function RescheduleForm({ l, onClose }: { l: CalLesson; onClose: () => void }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(requestReschedule, {});
  useDone(s, onClose);
  const late = l.hoursUntil < 12;
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="lesson_id" value={l.id} />
      <p className="text-xs text-slate-500">The student must accept before the calendar changes.</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-medium text-slate-600">New date<input type="date" name="date" defaultValue={l.date} required className={fieldCls + " mt-1"} /></label>
        <label className="text-xs font-medium text-slate-600">New time<input type="time" name="time" defaultValue={l.time} required className={fieldCls + " mt-1"} /></label>
      </div>
      <label className="block text-xs font-medium text-slate-600">Reason / note (optional)<textarea name="note" rows={2} maxLength={500} className={fieldCls + " mt-1"} /></label>
      {l.seriesId && (
        <div className="space-y-1 text-sm">
          <label className="flex items-center gap-2"><input type="radio" name="scope" value="this" defaultChecked />Only this lesson</label>
          <label className="flex items-center gap-2"><input type="radio" name="scope" value="future" />This and all future lessons</label>
        </div>
      )}
      <p className={`rounded-xl p-2.5 text-xs ${late ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
        {late ? "Under 12h notice: this is a late change and may still be billed." : "More than 12h notice: free to reschedule."}
      </p>
      <Err s={s} /><Button type="submit" className="w-full" disabled={pending}>{pending ? "Sending…" : "Send request"}</Button>
    </form>
  );
}

const ATT = [["present", "Present", "bills lesson", "peer-checked:border-scola-primary peer-checked:bg-sky-50 peer-checked:text-sky-700"],
  ["no_show", "No-Show", "bills lesson", "peer-checked:border-amber-300 peer-checked:bg-amber-50 peer-checked:text-amber-800"],
  ["excused", "Excused", "keeps balance", "peer-checked:border-emerald-300 peer-checked:bg-emerald-50 peer-checked:text-emerald-700"]] as const;

function CompleteForm({ l, onClose }: { l: CalLesson; onClose: () => void }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(completeLesson, {});
  useDone(s, onClose);
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="lesson_id" value={l.id} />
      {l.members.map((m) => (
        <div key={m.id}>
          <p className="mb-1 text-sm font-medium">{m.name}</p>
          <div className="flex gap-1.5">
            {ATT.map(([v, label, hint, on]) => (
              <label key={v} className="flex-1">
                <input type="radio" name={`att_${m.id}`} value={v} defaultChecked={v === "present"} className="peer sr-only" />
                <span className={`block cursor-pointer rounded-lg border border-scola-line px-2 py-1.5 text-center text-xs text-slate-500 ${on}`}>{label}<br /><span className="text-[10px] opacity-70">{hint}</span></span>
              </label>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-400">Excused students keep their balance and still receive the lesson notes and homework.</p>
      <Err s={s} /><Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Complete lesson"}</Button>
    </form>
  );
}

function CancelForm({ l, onClose }: { l: CalLesson; onClose: () => void }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(cancelLesson, {});
  useDone(s, onClose);
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="lesson_id" value={l.id} />
      <p className={`rounded-xl p-2.5 text-xs ${l.hoursUntil < 12 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
        {l.hoursUntil < 12 ? "Under 12h notice. It is logged as a late cancellation; decide on billing in the student's ledger." : "More than 12h notice: the balance is preserved."}
      </p>
      <Err s={s} /><Button type="submit" className="w-full" disabled={pending}>{pending ? "Cancelling…" : "Cancel this lesson"}</Button>
    </form>
  );
}

export function LessonModal({ lesson: l, templates, initialMode, onClose }: {
  lesson: CalLesson; templates: { id: string; title: string }[]; initialMode: Mode; onClose: () => void;
}) {
  const [mode, setMode] = useState<Mode>(l.status === "scheduled" ? initialMode : "menu");
  const tpl = templates.find((t) => t.id === l.templateId);
  const item = (Icon: typeof Video, label: string, m: Mode) => (
    <button key={m} onClick={() => setMode(m)} className="flex w-full items-center gap-3 rounded-xl border border-scola-line px-3 py-2.5 text-left text-sm hover:bg-scola-bg">
      <Icon size={16} className="text-scola-primary" />{label}
    </button>
  );
  return (
    <Modal title={l.title} onClose={onClose}>
      <p className="mb-1 text-sm text-slate-500">{l.whenLabel} · {l.durationMin} min · {l.kind === "group" ? "Group" : "Individual"}</p>
      <p className="mb-3 text-xs text-slate-400">Template: {tpl?.title ?? "none"}{l.seriesId ? " · weekly series" : ""}</p>
      {l.pending && <div className="mb-3"><Pill tone="amber">Reschedule pending → {l.proposedLabel}{l.pendingMine ? " (waiting for the student)" : ""}</Pill></div>}
      {l.status !== "scheduled" ? <Pill tone={l.status === "completed" ? "green" : "slate"}>{l.status === "completed" ? "Completed" : "Cancelled"}</Pill> : mode === "menu" ? (
        <div className="space-y-2">
          <Link href={`/tutor/lesson/${l.id}`} className="flex w-full items-center gap-3 rounded-xl bg-scola-primary px-3 py-2.5 text-sm font-medium text-white hover:bg-scola-dark"><Video size={16} />Enter Lesson Room</Link>
          {item(Layers, "Attach / Change Template", "template")}
          {item(CalendarClock, "Reschedule", "reschedule")}
          {item(CheckCircle2, "Complete & Log Attendance", "complete")}
          {item(XCircle, "Cancel lesson", "cancel")}
        </div>
      ) : (
        <>
          <button onClick={() => setMode("menu")} className="mb-3 text-xs text-scola-primary">← Back</button>
          {mode === "template" && <TemplateForm l={l} templates={templates} onClose={onClose} />}
          {mode === "reschedule" && <RescheduleForm l={l} onClose={onClose} />}
          {mode === "complete" && <CompleteForm l={l} onClose={onClose} />}
          {mode === "cancel" && <CancelForm l={l} onClose={onClose} />}
        </>
      )}
    </Modal>
  );
}
