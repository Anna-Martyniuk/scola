"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { requestReschedule } from "@/app/student/schedule/actions";
import type { ActionState } from "@/lib/tutor/types";

function Form({ lessonId, date, time, hoursUntil }: { lessonId: string; date: string; time: string; hoursUntil: number }) {
  const [s, run, pending] = useActionState<ActionState, FormData>(requestReschedule, {});
  const { close } = useDialog();
  useEffect(() => { if (s.ok) close(); }, [s.ok, close]);
  const late = hoursUntil < 12;
  return (
    <form action={run} className="space-y-3">
      <input type="hidden" name="lesson_id" value={lessonId} />
      <p className="text-xs text-slate-500">Pick any date and time. Your tutor must accept it before the lesson moves.</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-medium text-slate-600">Date<input type="date" name="date" defaultValue={date} required className={fieldCls + " mt-1"} /></label>
        <label className="text-xs font-medium text-slate-600">Time<input type="time" name="time" defaultValue={time} required className={fieldCls + " mt-1"} /></label>
      </div>
      <label className="block text-xs font-medium text-slate-600">Reason (optional)<textarea name="note" rows={2} maxLength={500} className={fieldCls + " mt-1"} /></label>
      <p className={`rounded-xl p-2.5 text-xs ${late ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
        {late ? "Less than 12h away: your tutor may still bill this lesson." : "More than 12h notice: free to reschedule."}
      </p>
      {s.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{s.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Sending…" : "Send request"}</Button>
    </form>
  );
}

export function RequestRescheduleDialog(props: { lessonId: string; date: string; time: string; hoursUntil: number }) {
  return <Dialog label="Request Reschedule" title="Request a new time" variant="ghost" className="!py-1.5 text-xs"><Form {...props} /></Dialog>;
}
