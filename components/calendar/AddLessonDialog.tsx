"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, useDialog, fieldCls } from "@/components/ui/dialog";
import { addLessons } from "@/app/tutor/calendar/actions";
import type { ActionState } from "@/lib/tutor/types";

type Props = { students: { id: string; name: string }[]; groups: { id: string; name: string; schedule: string }[]; defaultDate: string };

function Form({ students, groups, defaultDate }: Props) {
  const [s, run, pending] = useActionState<ActionState, FormData>(addLessons, {});
  const { close } = useDialog();
  const [target, setTarget] = useState("");
  const [repeat, setRepeat] = useState(false);
  const [useSchedule, setUseSchedule] = useState(false);
  useEffect(() => { if (s.ok) close(); }, [s.ok, close]);
  const group = groups.find((g) => `g:${g.id}` === target);
  const sched = !!group && useSchedule;
  return (
    <form action={run} className="space-y-3">
      <select name="target" value={target} onChange={(e) => { setTarget(e.target.value); setUseSchedule(false); }} required className={fieldCls}>
        <option value="" disabled>Student or group…</option>
        {students.length > 0 && <optgroup label="Students">{students.map((x) => <option key={x.id} value={`s:${x.id}`}>{x.name}</option>)}</optgroup>}
        {groups.length > 0 && <optgroup label="Groups">{groups.map((g) => <option key={g.id} value={`g:${g.id}`}>{g.name}</option>)}</optgroup>}
      </select>
      {group && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="use_schedule" checked={useSchedule} onChange={(e) => setUseSchedule(e.target.checked)} />
          Create lessons from the group schedule <span className="text-xs text-slate-400">({group.schedule})</span>
        </label>
      )}
      <div className="grid grid-cols-3 gap-2">
        <label className="col-span-3 text-xs font-medium text-slate-600 sm:col-span-1">{sched ? "Start from" : "Date"}<input type="date" name="date" defaultValue={defaultDate} required className={fieldCls + " mt-1"} /></label>
        {!sched && <>
          <label className="text-xs font-medium text-slate-600">Time<input type="time" name="time" defaultValue="17:00" required className={fieldCls + " mt-1"} /></label>
          <label className="text-xs font-medium text-slate-600">Length
            <select name="duration" defaultValue="60" className={fieldCls + " mt-1"}>{[30, 45, 60, 90, 120].map((d) => <option key={d} value={d}>{d} min</option>)}</select>
          </label>
        </>}
      </div>
      {!sched && (
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="repeat" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />Repeat weekly</label>
      )}
      {(repeat || sched) && (
        <label className="block text-xs font-medium text-slate-600">Number of weeks
          <input type="number" name="weeks" min={2} max={52} defaultValue={12} className={fieldCls + " mt-1 w-28"} />
        </label>
      )}
      {s.error && <p role="alert" className="rounded-xl bg-red-50 p-2.5 text-xs text-red-700">{s.error}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Adding…" : "Add to calendar"}</Button>
    </form>
  );
}

export function AddLessonDialog(props: Props) {
  return <Dialog label="+ Add Lesson" title="Add lesson"><Form {...props} /></Dialog>;
}
